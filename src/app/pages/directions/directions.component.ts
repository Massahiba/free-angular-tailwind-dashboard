import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DirectionService, Direction } from '../../shared/services/direction.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';
import { FormFieldComponent } from '../../shared/components/ui/form-field/form-field.component';

/**
 * Composant de gestion des directions/départements
 * Permet de créer, afficher, modifier et supprimer des directions
 */
@Component({
  selector: 'app-directions',
  standalone: true,
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, ComponentCardComponent, ModalComponent, FormFieldComponent],
  templateUrl: './directions.component.html',
  styles: ``
})
export class DirectionsComponent implements OnInit {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  
  /** Liste complète des directions chargées depuis l'API */
  directions: Direction[] = [];
  
  /** Terme de recherche saisi par l'utilisateur */
  searchTerm: string = '';
  
  /** Indicateur de chargement (affiche un spinner pendant les requêtes) */
  isLoading: boolean = false;

  /** Colonne de tri actuelle */
  sortColumn: string = 'libelle';
  
  /** Direction du tri (asc = ascendant, desc = descendant) */
  sortDirection: 'asc' | 'desc' = 'asc';

  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  
  /** Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /** Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /** Flag pour savoir si on est en mode édition (true) ou création (false) */
  isEditMode: boolean = false;
  
  /** Direction actuellement sélectionnée pour édition ou suppression */
  selectedDirection: Direction | null = null;

  // ============================================================
  //  MESSAGES UTILISATEUR
  // ============================================================
  
  /** Message d'erreur global (affiché en haut de la page) */
  errorMessage: string = '';

  /** Message de succès (affiché en haut de la page) */
  successMessage: string = '';

  // ============================================================
  //  DONNÉES DU FORMULAIRE
  // ============================================================
  
  /** Objet formulaire contenant les données saisies par l'utilisateur */
  formData: Direction = {
    libelle: ''
  };

  /** Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};

  constructor(private directionService: DirectionService) {}

  /**
   * Méthode de cycle de vie Angular - exécutée au chargement du composant
   * Charge la liste des directions depuis l'API
   */
  ngOnInit() {
    this.loadData();
  }

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================

  /**
   * Charge toutes les directions depuis l'API Django
   * Gère les états de chargement et les erreurs
   */
  loadData() {
    this.isLoading = true;
    this.errorMessage = '';
    
    this.directionService.getAll().subscribe({
      next: (data) => {
        this.directions = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des directions:', error);
        this.errorMessage = 'Impossible de charger les directions. Vérifiez que l\'API Django est en cours d\'exécution.';
        this.isLoading = false;
      }
    });
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================

  /**
   * Getter qui filtre les directions en fonction du terme de recherche
   * Recherche dans: libellé
   * @returns Liste filtrée des directions
   */
  get filtered() {
    let result = this.directions;
    
    if (this.searchTerm) {
      result = result.filter(d =>
        d.libelle.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
    
    return this.sortData(result);
  }

  sortData(data: Direction[]): Direction[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'libelle':
          comparison = a.libelle.localeCompare(b.libelle);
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

  // ============================================================
  //  GESTION DES MODALES
  // ============================================================

  /**
   * Ouvre la modale de création d'une nouvelle direction
   * Réinitialise le formulaire avec des valeurs par défaut
   */
  openCreateModal() {
    this.isEditMode = false;
    this.resetForm();
    this.showModal = true;
  }

  /**
   * Ouvre la modale en mode édition
   * Pré-remplit le formulaire avec les données de la direction sélectionnée
   * @param direction La direction à modifier
   */
  openEditModal(direction: Direction) {
    this.isEditMode = true;
    this.selectedDirection = direction;
    this.formData = { ...direction };  // Copie des données pour éviter la modification directe
    this.showModal = true;
  }

  /**
   * Ferme la modale de création/édition
   * Réinitialise le formulaire et les erreurs
   */
  closeModal() {
    this.showModal = false;
    this.resetForm();
  }

  /**
   * Ouvre la modale de confirmation avant suppression
   * @param direction La direction à supprimer
   */
  openDeleteModal(direction: Direction) {
    this.selectedDirection = direction;
    this.showDeleteModal = true;
  }

  /**
   * Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedDirection = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================

  /**
   * Valide les champs du formulaire
   * Vérifie: libellé obligatoire
   * @returns true si le formulaire est valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};
    if (!this.formData.libelle.trim()) this.errors['libelle'] = 'Libellé requis';
    return Object.keys(this.errors).length === 0;
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================

  /**
   * Sauvegarde une direction (création ou modification)
   * En MODE CRÉATION: envoie POST à l'API Django
   * En MODE ÉDITION: envoie PUT à l'API Django
   */
  saveData() {
    // Validation obligatoire avant envoi
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Nettoyer les données en ne gardant que le champ modifiable
    // Exclure: id, date_creation, date_modification, cree_par, modifie_par
    const cleanData = {
      libelle: this.formData.libelle
    } as Direction;

    if (this.isEditMode && this.selectedDirection?.id) {
      // MODE ÉDITION - Mise à jour d'une direction existante
      this.directionService.update(this.selectedDirection.id, cleanData).subscribe({
        next: (updated) => {
          // Mettre à jour la liste locale avec les nouvelles données
          const index = this.directions.findIndex(d => d.id === updated.id);
          if (index !== -1) {
            this.directions[index] = updated;
          }
          this.successMessage = 'Direction modifiée avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la modification:', error);
          this.errorMessage = 'Erreur lors de la modification de la direction';
          this.isLoading = false;
        }
      });
    } else {
      // MODE CRÉATION - Ajout d'une nouvelle direction
      this.directionService.create(cleanData).subscribe({
        next: (newDirection) => {
          // Ajouter la nouvelle direction à la liste locale
          this.directions.push(newDirection);
          this.successMessage = 'Direction créée avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la création:', error);
          this.errorMessage = 'Erreur lors de la création de la direction';
          this.isLoading = false;
        }
      });
    }
  }

  /**
   * Supprime une direction de la base de données
   * Note: La suppression peut échouer si la direction est utilisée par des missions
   * (protection au niveau du backend Django)
   */
  deleteData() {
    if (this.selectedDirection?.id) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.directionService.delete(this.selectedDirection.id).subscribe({
        next: () => {
          // Retirer la direction de la liste locale
          this.directions = this.directions.filter(d => d.id !== this.selectedDirection?.id);
          this.successMessage = 'Direction supprimée avec succès!';
          this.isLoading = false;
          this.closeDeleteModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.errorMessage = 'Erreur lors de la suppression de la direction. Elle est peut-être utilisée par des missions.';
          this.isLoading = false;
          this.closeDeleteModal();
        }
      });
    }
  }

  // ============================================================
  //  UTILITAIRES
  // ============================================================

  /**
   * Réinitialise le formulaire avec des valeurs par défaut
   * Efface également les erreurs de validation
   */
  private resetForm() {
    this.formData = { libelle: '' };
    this.errors = {};
  }
}
