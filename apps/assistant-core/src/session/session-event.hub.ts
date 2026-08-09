import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { SessionEvent } from '@nexa/shared';

interface HubEvent {
  conversationId: string;
  event: SessionEvent;
}

@Injectable()
export class SessionEventHub {
  private readonly subject = new Subject<HubEvent>();

  publish(conversationId: string, event: SessionEvent): void {
    this.subject.next({ conversationId, event });
  }

  observe(conversationId: string): Observable<MessageEvent> {
    return this.subject.asObservable().pipe(
      filter((item) => item.conversationId === conversationId),
      map((item) => ({
        type: item.event.type,
        data: item.event,
      })),
    );
  }
}
