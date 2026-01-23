import { Button } from "../../components/Button";
import { Message } from "../../components/Message";
import { useNotifications } from "../../hooks/useNotifications";
import { addMessage } from "../../services/notifications";

export const Home = () => {
    const { messages } = useNotifications();
    return (
        <div className="flex flex-col gap-4 align-center justify-center">
            <h1 className="text-2xl font-bold">Home</h1>

            <Button onClick={() => addMessage('Hola')}>Enviar</Button>

            <div className="flex flex-col gap-4">
                {messages.map((message) => (
                    <Message
                        key={message.id}
                        avatarUrl="https://robohash.org/set_set3/bgset_bg1/3.14159?size=500x500"
                        name="Juan"
                        timestamp={message.timestamp}
                        content={message.content}
                        tags={[
                            { label: 'data', variant: 'question' },
                            { label: 'info', variant: 'help' },
                        ]}
                    />
                ))}
            </div>
        </div>
    );
};