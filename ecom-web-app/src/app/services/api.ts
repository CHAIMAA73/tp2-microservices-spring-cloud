import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

const GATEWAY = 'http://localhost:8888';

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  getProducts(): Observable<any[]> {
    return this.http.get<any>(`${GATEWAY}/INVENTORY-SERVICE/products`)
      .pipe(map(res => res._embedded?.products ?? []));
  }

  getCustomers(): Observable<any[]> {
    return this.http.get<any>(`${GATEWAY}/CUSTOMER-SERVICE/customers`)
      .pipe(map(res => res._embedded?.customers ?? []));
  }

  getCustomer(id: string): Observable<any> {
    return this.http.get<any>(`${GATEWAY}/CUSTOMER-SERVICE/customers/${id}`);
  }

  getBillsByCustomer(customerId: string): Observable<any[]> {
    return this.http.get<any>(`${GATEWAY}/BILLING-SERVICE/bills/search/findByCustomerId?customerId=${customerId}`)
      .pipe(map(res => res._embedded?.bills ?? []));
  }

  getFullBill(billId: string): Observable<any> {
    return this.http.get<any>(`${GATEWAY}/BILLING-SERVICE/fullBill/${billId}`);
  }
}
