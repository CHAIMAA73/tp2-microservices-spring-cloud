import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Api } from '../services/api';

@Component({
  selector: 'app-products',
  imports: [DecimalPipe],
  templateUrl: './products.html'
})
export class Products implements OnInit {
  private api = inject(Api);
  products = signal<any[]>([]);
  error = signal<string>('');

  ngOnInit(): void {
    this.api.getProducts().subscribe({
      next: data => this.products.set(data),
      error: err => this.error.set('Erreur de chargement des produits : ' + err.message)
    });
  }
}
