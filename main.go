package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
	"time"
)

// --- 1. MODELO DE DATOS Y "BASE DE DATOS" LOCAL ---

type Message struct {
	ID        int       `json:"id"`
	Content   string    `json:"content"`
	Timestamp time.Time `json:"timestamp"`
}

type Database struct {
	sync.RWMutex // Permite que muchos lean, pero solo uno escriba a la vez
	Messages     []Message
}

var db = &Database{Messages: []Message{}}

// --- 2. EL BROKER (EL MOTOR REACTIVO) ---

type Broker struct {
	Notifier       chan Message
	newClients     chan chan Message
	closingClients chan chan Message
	clients        map[chan Message]bool
}

func NewBroker() *Broker {
	b := &Broker{
		Notifier:       make(chan Message),
		newClients:     make(chan chan Message),
		closingClients: make(chan chan Message),
		clients:        make(map[chan Message]bool),
	}
	go b.listen()
	return b
}

func (b *Broker) listen() {
	for {
		select {
		case s := <-b.newClients:
			b.clients[s] = true
		case s := <-b.closingClients:
			delete(b.clients, s)
		case msg := <-b.Notifier:
			for clientChan := range b.clients {
				clientChan <- msg
			}
		}
	}
}

// --- 3. CORS MIDDLEWARE ---

func cors(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		next(w, r)
	}
}

// --- 4. HANDLERS (LAS FUNCIONES DE LOS ENDPOINTS) ---

// Handler para AGREGAR un mensaje (POST)
func createMessageHandler(broker *Broker) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "Método no permitido", http.StatusMethodNotAllowed)
			return
		}

		// Creamos el mensaje
		db.Lock() // Bloqueamos para escribir
		newMessage := Message{
			ID:        len(db.Messages) + 1,
			Content:   r.FormValue("content"), // Lee el parámetro "content" del formulario o URL
			Timestamp: time.Now(),
		}
		db.Messages = append(db.Messages, newMessage)
		db.Unlock() // Desbloqueamos

		// NOTIFICACIÓN REACTIVA: Avisamos al broker del nuevo mensaje
		broker.Notifier <- newMessage

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(newMessage)
	}
}

// Handler para CONSULTAR todos los mensajes (GET)
func getMessagesHandler(w http.ResponseWriter, r *http.Request) {
	db.RLock() // Bloqueo de lectura (varios pueden leer a la vez)
	defer db.RUnlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(db.Messages)
}

// Handler para la SUBSCRIPCIÓN SSE
func (b *Broker) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("Access-Control-Allow-Origin", "*")

	messageChan := make(chan Message)
	b.newClients <- messageChan

	defer func() {
		b.closingClients <- messageChan
	}()

	for {
		select {
		case msg := <-messageChan:
			// Convertimos el objeto mensaje a JSON para enviarlo por el stream
			msgJSON, _ := json.Marshal(msg)
			fmt.Fprintf(w, "data: %s\n\n", msgJSON)
			w.(http.Flusher).Flush()
		case <-r.Context().Done():
			return
		}
	}
}

// --- 4. MAIN ---

func main() {
	broker := NewBroker()

	// Endpoint 1: Suscribirse (SSE)
	http.Handle("/stream", broker)

	// Endpoint 2: Consultar historial (GET)
	http.HandleFunc("/messages", cors(getMessagesHandler))

	// Endpoint 3: Agregar nuevo mensaje (POST)
	http.HandleFunc("/add", cors(createMessageHandler(broker)))

	fmt.Println("Servidor iniciado en http://localhost:8080")
	http.ListenAndServe(":8080", nil)
}
