import { Chat } from "@/components/Chat";
import { useChats } from "./useChats";

export const Chats = ({ username }: { username: string }) => {
    const { connectionState, send, messages } = useChats();

    return (
        <div>
            <Chat connectionState={connectionState} send={send} username={username} messages={messages} />
        </div>
    );
}