import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Api } from '../services/api';

@Component({
  selector: 'app-bill-details',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './bill-details.html'
})
export class BillDetails implements OnInit {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  bill = signal<any>(null);
  error = signal<string>('');

  total = computed(() =>
    (this.bill()?.productItems ?? [])
      .reduce((sum: number, pi: any) => sum + pi.unitPrice * pi.quantity, 0)
  );

  ngOnInit(): void {
    const billId = this.route.snapshot.params['billId'];
    this.api.getFullBill(billId).subscribe({
      next: data => this.bill.set(data),
      error: err => this.error.set('Erreur de chargement de la facture : ' + err.message)
    });
  }
}
