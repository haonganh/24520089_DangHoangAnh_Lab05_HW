import { useEffect } from 'react';
import Pusher from 'pusher-js';

/**
 * Leak-free Pusher room subscription hook.
 * Dependency array is strictly [roomId, dispatch] (never [messages])
 * to preserve exactly 1 WebSocket connection across 20+ messages.
 */
export function useRealtimeRoom(roomId, dispatch) {
  useEffect(() => {
    if (!roomId || !dispatch) return undefined;

    const pusherKey = import.meta.env.VITE_PUSHER_KEY;
    const pusherCluster = import.meta.env.VITE_PUSHER_CLUSTER;
    if (!pusherKey || !pusherCluster) {
      return undefined;
    }

    const pusher = new Pusher(pusherKey, {
      cluster: pusherCluster,
    });

    const channel = pusher.subscribe(`room-${roomId}`);

    channel.bind('new-message', (data) => {
      dispatch({ type: 'APPEND_MESSAGE', payload: data });
    });

    channel.bind('evidence-updated', (data) => {
      if (data?.document) {
        dispatch({ type: 'UPSERT_MESSAGE', payload: data.document });
      }
    });

    // Mandatory Teardown: prevents socket accumulation
    return () => {
      channel.unbind_all();
      pusher.unsubscribe(`room-${roomId}`);
      pusher.disconnect();
    };
  }, [roomId, dispatch]); // NO [messages] state array
}
