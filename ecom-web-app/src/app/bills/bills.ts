import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Api } from '../services/api';

@Component({
  selector: 'app-bills',
  imports: [DatePipe],
  templateUrl: './bills.html'
})
export class Bills implements OnInit {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  customerId = '';
  customer = signal<any>(null);
  bills = signal<any[]>([]);
  error = signal<string>('');

  ngOnInit(): void {
    this.customerId = this.route.snapshot.params['customerId'];
    this.api.getCustomer(this.customerId).subscribe({
      next: c => this.customer.set(c)
    });
    this.api.getBillsByCustomer(this.customerId).subscribe({
      next: data => this.bills.set(data),
      error: err => this.error.set('Erreur de chargement des factures : ' + err.message)
    });
  }

  showDetails(bill: any): void {
    this.router.navigateByUrl('/bill-details/' + bill.id);
  }
}
