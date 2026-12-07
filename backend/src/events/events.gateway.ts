import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger = new Logger('HospitalOSEventsGateway');

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-department')
  handleJoinDepartment(client: Socket, departmentId: string) {
    client.join(`department:${departmentId}`);
    return { status: 'joined', departmentId };
  }

  // Real-time Event Broadcasters
  broadcastQueueUpdate(payload: any) {
    this.server.emit('queue-updated', payload);
    if (payload.departmentId) {
      this.server.to(`department:${payload.departmentId}`).emit('department-queue-updated', payload);
    }
  }

  broadcastDoctorCall(payload: any) {
    this.server.emit('doctor-called-patient', payload);
  }

  broadcastBedStatusChange(payload: any) {
    this.server.emit('bed-status-changed', payload);
  }

  broadcastCommandCenterAlert(payload: any) {
    this.server.emit('command-center-alert', payload);
  }

  broadcastNotification(userId: string, payload: any) {
    this.server.emit(`notification:${userId}`, payload);
    this.server.emit('notification-broadcast', payload);
  }
}
