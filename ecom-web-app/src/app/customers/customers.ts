import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api } from '../services/api';

@Component({
  selector: 'app-customers',
  templateUrl: './customers.html'
})
export class Customers implements OnInit {
  private api = inject(Api);
  private router = inject(Router);
  customers = signal<any[]>([]);
  error = signal<string>('');

  ngOnInit(): void {
    this.api.getCustomers().subscribe({
      next: data => this.customers.set(data),
      error: err => this.error.set('Erreur de chargement des clients : ' + err.message)
    });
  }

  showBills(customer: any): void {
    this.router.navigateByUrl('/bills/' + customer.id);
  }
}
