import { WebSocketServer, WebSocket } from 'ws';

let wssInstance: WebSocketServer | null = null;

export function initWebSocket(wss: WebSocketServer): void {
  wssInstance = wss;
}

export function broadcastToProject(projectId: string, payload: object): void {
  if (!wssInstance) return;
  const data = JSON.stringify(payload);
  wssInstance.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && (client as any).projectId === projectId) {
      client.send(data);
    }
  });
}