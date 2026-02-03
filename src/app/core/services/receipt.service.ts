import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Receipt } from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class ReceiptService {
  private apiService = inject(ApiService);

  /**
   * Get receipt by public ID
   */
  getReceiptByPublicId(receiptPublicId: string): Observable<Receipt> {
    return this.apiService.get<Receipt>(`/v1/receipts/${receiptPublicId}`);
  }
}
