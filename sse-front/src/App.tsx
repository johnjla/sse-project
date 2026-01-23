import { useState } from 'react'
import './App.css'
import { Home } from '@/page/Home'
import { Maps } from '@/page/Maps'
import { Chats } from '@/page/Chats'

function getRandomInt(max: number) {
  return Math.floor(Math.random() * max);
}


function App() {
  const username = `User${getRandomInt(1000)}`


  return (
    <>
      <Chats username={username} />
    </>
  )
}

export default App
