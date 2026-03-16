import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { getSocket } from "../sockets/socket";
import { syncSocketEvents } from "../api/todoApi";

export const useTasks = (boardId) => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!boardId) return;
    const socket = getSocket();
    if (!socket) return;

    socket.emit("board:join", { boardId });
    syncSocketEvents(socket, boardId, dispatch);

    return () => {
      socket.emit("board:leave", { boardId });
    };
  }, [boardId, dispatch]);
};
