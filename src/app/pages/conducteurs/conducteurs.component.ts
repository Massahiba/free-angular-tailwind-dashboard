import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ConducteurService, Conducteur } from '../../shared/services/conducteur.service';
import { DataRefreshService } from '../../shared/services/data-refresh.service';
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
export class ConducteursComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  conducteurs: Conducteur[] = [];
  searchTerm: string = '';
  isLoading: boolean = false;
  filterDisponibilite: 'tous' | 'disponibles' | 'indisponibles' = 'tous';

  /** Colonne de tri actuelle */
  sortColumn: string = 'nom';
  
  /** Direction du tri (asc = ascendant, desc = descendant) */
  sortDirection: 'asc' | 'desc' = 'asc';

  showModal: boolean = false;
  showDeleteModal: boolean = false;
  isEditMode: boolean = false;
  selectedConducteur: Conducteur | null = null;

  /** Message d'erreur global */
  errorMessage: string = '';

  /** Message de succès */
  successMessage: string = '';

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

  constructor(
    private conducteurService: ConducteurService,
    private dataRefreshService: DataRefreshService
  ) {}

  ngOnInit() {
    this.loadData();
    
    // Écouter les changements de conducteurs depuis d'autres composants
    this.dataRefreshService.onConducteurRefresh
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        console.log('🔔 [ConducteursComponent] Notification reçue: Rechargement des conducteurs');
        this.loadData();
      });
    
    // Rafraîchir automatiquement la liste toutes les 5 minutes
    // pour détecter les changements de disponibilité (missions terminées)
    setInterval(() => {
      console.log('🔄 [ConducteursComponent] Rafraîchissement automatique (5 min)');
      this.loadData();
    }, 5 * 60 * 1000); // 5 minutes
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Formate automatiquement le numéro de téléphone au format XX XX XX XX
   * @param event Événement de saisie du clavier
   */
  formatPhoneNumber(event: any): void {
    let value = event.target.value.replace(/\s/g, ''); // Retirer les espaces
    
    // Ne garder que les chiffres
    value = value.replace(/\D/g, '');
    
    // Limiter à 8 chiffres
    if (value.length > 8) {
      value = value.substring(0, 8);
    }
    
    // Ajouter les espaces tous les 2 chiffres
    let formatted = '';
    for (let i = 0; i < value.length; i++) {
      if (i > 0 && i % 2 === 0) {
        formatted += ' ';
      }
      formatted += value[i];
    }
    
    this.formData.telephone = formatted;
  }

  loadData() {
    this.isLoading = true;
    this.errorMessage = '';
    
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
        this.errorMessage = 'Impossible de charger les conducteurs. Vérifiez que l\'API Django est en cours d\'exécution.';
        this.isLoading = false;
      }
    });
  }

  onFilterChange() {
    this.loadData();
  }

  get filtered() {
    let result = this.conducteurs;
    
    if (this.searchTerm) {
      result = result.filter(c =>
        c.nom.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        c.prenom.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
    
    return this.sortData(result);
  }

  sortData(data: Conducteur[]): Conducteur[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'nom':
          comparison = a.nom.localeCompare(b.nom);
          break;
        case 'prenom':
          comparison = a.prenom.localeCompare(b.prenom);
          break;
        case 'telephone':
          comparison = (a.telephone || '').localeCompare(b.telephone || '');
          break;
        case 'disponible':
          comparison = (a.disponible ? 1 : 0) - (b.disponible ? 1 : 0);
          break;
        default:
          comparison = 0;
      }

      return this.sortDirection === 'asc' ? comparison : -comparison;
    });
  }

  changeSortColumn(column: string) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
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
    
    // Extraire le numéro sans l'indicatif +226 et le formater
    if (conducteur.telephone && conducteur.telephone.startsWith('+226')) {
      const phoneOnly = conducteur.telephone.substring(4); // Retirer +226
      // Reformater avec espaces XX XX XX XX
      let formatted = '';
      for (let i = 0; i < phoneOnly.length && i < 8; i++) {
        if (i > 0 && i % 2 === 0) {
          formatted += ' ';
        }
        formatted += phoneOnly[i];
      }
      this.formData.telephone = formatted;
    }
    
    this.showModal = true;
  }

  validateForm(): boolean {
    this.errors = {};
    
    // Validation nom et prénom
    if (!this.formData.nom.trim()) this.errors['nom'] = 'Nom requis';
    if (!this.formData.prenom.trim()) this.errors['prenom'] = 'Prénom requis';
    
    // Validation du numéro de téléphone
    if (this.formData.telephone && this.formData.telephone.trim()) {
      const phoneDigits = this.formData.telephone.replace(/\s/g, ''); // Retirer les espaces
      
      // Vérifier la longueur (doit être 8 chiffres)
      if (phoneDigits.length !== 8) {
        this.errors['telephone'] = 'Le numéro doit contenir exactement 8 chiffres';
      } 
      // Vérifier que ce sont bien des chiffres
      else if (!/^\d+$/.test(phoneDigits)) {
        this.errors['telephone'] = 'Le numéro ne doit contenir que des chiffres';
      }
    }
    
    return Object.keys(this.errors).length === 0;
  }

  saveData() {
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Ajouter l'indicatif +226 au numéro de téléphone (sans espaces pour la base de données)
    const phoneWithCode = this.formData.telephone 
      ? `+226${this.formData.telephone.replace(/\s/g, '')}` 
      : '';

    // Nettoyer les données en ne gardant que les champs modifiables
    const cleanData = {
      nom: this.formData.nom,
      prenom: this.formData.prenom,
      telephone: phoneWithCode,
      email: this.formData.email,
      nationalite: this.formData.nationalite,
      statut: this.formData.statut,
      disponible: this.formData.disponible,
      notes: this.formData.notes
    } as Conducteur;

    if (this.isEditMode && this.selectedConducteur?.id) {
      this.conducteurService.update(this.selectedConducteur.id, cleanData).subscribe({
        next: (data) => {
          // Mettre à jour la liste locale
          const index = this.conducteurs.findIndex(c => c.id === data.id);
          if (index !== -1) {
            this.conducteurs[index] = data;
          }
          this.successMessage = '✅ Conducteur modifié avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
          console.log('Conducteur mis à jour:', data);
        },
        error: (error) => {
          console.error('❌ Erreur lors de la modification:', error);
          this.errorMessage = 'Erreur lors de la modification du conducteur.';
          setTimeout(() => { this.errorMessage = ''; }, 3000);
          this.isLoading = false;
        }
      });
    } else {
      this.conducteurService.create(cleanData).subscribe({
        next: (data) => {
          // Ajouter à la liste locale
          this.conducteurs.push(data);
          this.successMessage = '✅ Conducteur créé avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
          console.log('✅ Conducteur créé:', data);
        },
        error: (error) => {
          console.error('❌ Erreur lors de la création:', error);
          this.errorMessage = 'Erreur lors de la création du conducteur.';
          this.closeModal();
          //setTimeout(() => { this.errorMessage = ''; }, 3000);
          this.isLoading = false;
        }
      });
    }
  }

  openDeleteModal(conducteur: Conducteur) {
    this.selectedConducteur = conducteur;
    this.showDeleteModal = true;
  }

  deleteData() {
    if (!this.selectedConducteur?.id) {
      console.error('❌ Aucun conducteur sélectionné pour désactivation');
      return;
    }

    const conducteurId = this.selectedConducteur.id;
    console.log('Tentative de désactivation du conducteur ID:', conducteurId);
    
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.conducteurService.delete(conducteurId).subscribe({
      next: (conducteurDesactive) => {
        console.log('✅ Conducteur désactivé avec succès:', conducteurDesactive);
        
        // Mettre à jour le conducteur dans la liste locale avec les nouvelles données
        const index = this.conducteurs.findIndex(c => c.id === conducteurId);
        if (index !== -1) {
          this.conducteurs[index] = conducteurDesactive;
          console.log('Conducteur mis à jour dans la liste (statut: inactif, disponible: false)');
        }
        
        this.successMessage = '✅ Conducteur désactivé avec succès!';
        this.isLoading = false;
        this.closeDeleteModal();
        
        // Recharger la liste pour refléter les changements
        this.loadData();
        
        // Masquer le message après 3 secondes
        console.log(' Timer de 3 secondes démarré pour masquer le message');
        setTimeout(() => { 
          this.successMessage = ''; 
          console.log('✅ Message de succès masqué');
        }, 3000);
      },
      error: (error) => {
        console.error(' Erreur lors de la désactivation:', error);
        console.error(' Détails de l\'erreur:', {
          status: error.status,
          message: error.message,
          error: error.error
        });
        
        this.errorMessage = `Erreur lors de la désactivation du conducteur. ${error.status ? `(Code: ${error.status})` : ''}`;
        this.isLoading = false;
        this.closeDeleteModal();
      }
    });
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
