import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConducteurService, Conducteur } from '../../shared/services/conducteur.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { BadgeComponent } from '../../shared/components/ui/badge/badge.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';
import { FormFieldComponent } from '../../shared/components/ui/form-field/form-field.component';

@Component({
  selector: 'app-conducteurs',
  standalone: true,
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, ComponentCardComponent, BadgeComponent, ModalComponent, FormFieldComponent],
  templateUrl: './conducteurs.component.html',
  styles: ``
})
export class ConducteursComponent implements OnInit {

  conducteurs: Conducteur[] = [];
  searchTerm: string = '';
  isLoading: boolean = false;
  filterDisponibilite: 'tous' | 'disponibles' | 'indisponibles' = 'tous';

  showModal: boolean = false;
  showDeleteModal: boolean = false;
  isEditMode: boolean = false;
  selectedConducteur: Conducteur | null = null;

  formData: Conducteur = {
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    nationalite: 'Burkinabé',
    statut: 'actif',
    disponible: true
  };

  errors: { [key: string]: string } = {};

  constructor(private conducteurService: ConducteurService) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.isLoading = true;
    
    // Charger selon le filtre sélectionné
    let observable;
    switch(this.filterDisponibilite) {
      case 'disponibles':
        observable = this.conducteurService.getDisponibles();
        break;
      case 'indisponibles':
        observable = this.conducteurService.getIndisponibles();
        break;
      default:
        observable = this.conducteurService.getAll();
    }

    observable.subscribe({
      next: (data) => {
        this.conducteurs = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des conducteurs:', error);
        alert('Erreur lors du chargement des conducteurs.');
        this.isLoading = false;
      }
    });
  }

  onFilterChange() {
    this.loadData();
  }

  get filtered() {
    if (!this.searchTerm) return this.conducteurs;
    return this.conducteurs.filter(c =>
      c.nom.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
      c.prenom.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
      c.email?.toLowerCase().includes(this.searchTerm.toLowerCase())
    );
  }

  openCreateModal() {
    this.isEditMode = false;
    this.resetForm();
    this.showModal = true;
  }

  openEditModal(conducteur: Conducteur) {
    this.isEditMode = true;
    this.selectedConducteur = conducteur;
    this.formData = { ...conducteur };
    this.showModal = true;
  }

  validateForm(): boolean {
    this.errors = {};
    if (!this.formData.nom.trim()) this.errors['nom'] = 'Nom requis';
    if (!this.formData.prenom.trim()) this.errors['prenom'] = 'Prénom requis';
    return Object.keys(this.errors).length === 0;
  }

  saveData() {
    if (!this.validateForm()) return;

    if (this.isEditMode && this.selectedConducteur?.id) {
      this.conducteurService.update(this.selectedConducteur.id, this.formData).subscribe({
        next: (data) => {
          this.conducteurs = this.conducteurs.map(c =>
            c.id === this.selectedConducteur?.id ? data : c
          );
          alert('Conducteur modifié avec succès!');
          this.closeModal();
        },
        error: (error) => {
          console.error('Erreur lors de la modification:', error);
          alert('Erreur lors de la modification du conducteur.');
        }
      });
    } else {
      this.conducteurService.create(this.formData).subscribe({
        next: (data) => {
          this.conducteurs.push(data);
          alert('Conducteur créé avec succès!');
          this.closeModal();
        },
        error: (error) => {
          console.error('Erreur lors de la création:', error);
          alert('Erreur lors de la création du conducteur.');
        }
      });
    }
  }

  openDeleteModal(conducteur: Conducteur) {
    this.selectedConducteur = conducteur;
    this.showDeleteModal = true;
  }

  deleteData() {
    if (this.selectedConducteur?.id) {
      this.conducteurService.delete(this.selectedConducteur.id).subscribe({
        next: () => {
          this.conducteurs = this.conducteurs.filter(c => c.id !== this.selectedConducteur?.id);
          alert('Conducteur supprimé avec succès!');
          this.closeDeleteModal();
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression du conducteur.');
        }
      });
    }
  }

  closeModal() {
    this.showModal = false;
    this.resetForm();
  }

  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedConducteur = null;
  }

  private resetForm() {
    this.formData = {
      nom: '',
      prenom: '',
      telephone: '',
      email: '',
      nationalite: 'Burkinabé',
      statut: 'actif',
      disponible: true
    };
    this.errors = {};
  }

  getStatutBadgeColor(statut: string): 'success' | 'error' {
    return statut === 'actif' ? 'success' : 'error';
  }

  getDisponibilityBadgeColor(disponible: boolean): 'success' | 'warning' {
    return disponible ? 'success' : 'warning';
  }
}
