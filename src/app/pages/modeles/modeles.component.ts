import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModeleService, Modele } from '../../shared/services/modele.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { BadgeComponent } from '../../shared/components/ui/badge/badge.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';
import { FormFieldComponent } from '../../shared/components/ui/form-field/form-field.component';

/**
 * Composant de gestion des modèles de véhicules
 * Permet de créer, afficher, modifier et supprimer des modèles de véhicules
 */
@Component({
  selector: 'app-modeles',
  standalone: true,
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, ComponentCardComponent, BadgeComponent, ModalComponent, FormFieldComponent],
  templateUrl: './modeles.component.html',
  styles: ``
})
export class ModelesComponent implements OnInit {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  
  /** Liste complète des modèles chargés depuis l'API */
  modeles: Modele[] = [];
  
  /** Terme de recherche saisi par l'utilisateur */
  searchTerm: string = '';
  
  /** Indicateur de chargement (affiche un spinner pendant les requêtes) */
  isLoading: boolean = false;
  
  // Propriétés de tri
  sortColumn: string = 'designation';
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
  
  /** Modèle actuellement sélectionné pour édition ou suppression */
  selectedModele: Modele | null = null;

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
  formData: Modele = {
    designation: '',
    marque: 'TOYOTA',
    pays_origine: '',
    type_vehicule: 'BERLINE'
  };

  /** Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};

  constructor(private modeleService: ModeleService) {}

  /**
   * Méthode de cycle de vie Angular - exécutée au chargement du composant
   * Charge la liste des modèles depuis l'API
   */
  ngOnInit() {
    this.loadData();
  }

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================

  /**
   * Charge tous les modèles depuis l'API Django
   * Gère les états de chargement et les erreurs
   */
  loadData() {
    this.isLoading = true;
    this.errorMessage = '';
    
    this.modeleService.getAll().subscribe({
      next: (data) => {
        this.modeles = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des modèles:', error);
        this.errorMessage = 'Impossible de charger les modèles.veuillez réessayer plus tard.';
        this.isLoading = false;
      }
    });
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================

  /**
   * Getter qui filtre les modèles en fonction du terme de recherche
   * Recherche dans: désignation, marque, type de véhicule
   * @returns Liste filtrée des modèles
   */
  get filtered() {
    let result = this.modeles;
    
    if (this.searchTerm) {
      result = result.filter(m =>
        m.designation.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        m.marque.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        m.type_vehicule.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
    
    return this.sortData(result);
  }

  sortData(data: Modele[]): Modele[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'designation':
          comparison = a.designation.localeCompare(b.designation);
          break;
        case 'marque':
          comparison = a.marque.localeCompare(b.marque);
          break;
        case 'type_vehicule':
          comparison = a.type_vehicule.localeCompare(b.type_vehicule);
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
   * Ouvre la modale de création d'un nouveau modèle
   * Réinitialise le formulaire avec des valeurs par défaut
   */
  openCreateModal() {
    this.isEditMode = false;
    this.resetForm();
    this.showModal = true;
  }

  /**
   * Ouvre la modale en mode édition
   * Pré-remplit le formulaire avec les données du modèle sélectionné
   * @param modele Le modèle à modifier
   */
  openEditModal(modele: Modele) {
    this.isEditMode = true;
    this.selectedModele = modele;
    this.formData = { ...modele };  // Copie des données pour éviter la modification directe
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
   * @param modele Le modèle à supprimer
   */
  openDeleteModal(modele: Modele) {
    this.selectedModele = modele;
    this.showDeleteModal = true;
  }

  /**
   * Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedModele = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================

  /**
   * Valide les champs du formulaire
   * Vérifie: désignation et pays d'origine obligatoires
   * @returns true si le formulaire est valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};
    if (!this.formData.designation.trim()) this.errors['designation'] = 'Désignation requise';
    if (!this.formData.pays_origine.trim()) this.errors['pays_origine'] = 'Pays d\'origine requis';
    return Object.keys(this.errors).length === 0;
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================

  /**
   * Sauvegarde un modèle (création ou modification)
   * En MODE CRÉATION: envoie POST à l'API Django
   * En MODE ÉDITION: envoie PUT à l'API Django
   */
  saveData() {
    // Validation obligatoire avant envoi
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Nettoyer les données en ne gardant que les champs modifiables
    // Exclure: id, date_creation, date_modification, cree_par, modifie_par
    // NOTE: cree_par et modifie_par doivent être remplis automatiquement par le backend
    // via request.user (utilisateur extrait du token JWT)
    const cleanData = {
      designation: this.formData.designation.trim(),
      marque: this.formData.marque,
      pays_origine: this.formData.pays_origine.trim(),
      type_vehicule: this.formData.type_vehicule
    } as Modele;
    
    console.log('🔍 [DEBUG] Données envoyées au backend:', JSON.stringify(cleanData, null, 2));
    console.log('🔍 [DEBUG] Token présent dans localStorage:', !!localStorage.getItem('access_token'));
    console.log('🔍 [DEBUG] URL cible:', this.isEditMode ? `PUT /api/modeles/${this.selectedModele?.id}/` : 'POST /api/modeles/');

    if (this.isEditMode && this.selectedModele?.id) {
      // MODE ÉDITION - Mise à jour d'un modèle existant
      this.modeleService.update(this.selectedModele.id, cleanData).subscribe({
        next: (updated) => {
          // Mettre à jour la liste locale avec les nouvelles données
          const index = this.modeles.findIndex(m => m.id === updated.id);
          if (index !== -1) {
            this.modeles[index] = updated;
          }
          this.successMessage = 'Modèle modifié avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la modification:', error);
          this.errorMessage = 'Erreur lors de la modification du modèle';
          this.isLoading = false;
        }
      });
    } else {
      // MODE CRÉATION - Ajout d'un nouveau modèle
      this.modeleService.create(cleanData).subscribe({
        next: (newModele) => {
          console.log('✅ [DEBUG] Modèle créé - Réponse du backend:', newModele);
          console.log('🔍 [DEBUG] Champ cree_par:', newModele.cree_par || '❌ NON RENSEIGNÉ');
          
          // Ajouter le nouveau modèle à la liste locale
          this.modeles.push(newModele);
          this.successMessage = 'Modèle créé avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('❌ [DEBUG] Erreur lors de la création:', error);
          console.error('❌ [DEBUG] Détails de l\'erreur:', error.error);
          this.errorMessage = 'Erreur lors de la création du modèle';
          this.isLoading = false;
        }
      });
    }
  }

  /**
   * Supprime un modèle de la base de données
   * Note: La suppression peut échouer si le modèle est utilisé par des véhicules
   * (protection PROTECT au niveau du backend Django)
   */
  deleteData() {
    if (this.selectedModele?.id) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.modeleService.delete(this.selectedModele.id).subscribe({
        next: () => {
          // Retirer le modèle de la liste locale
          this.modeles = this.modeles.filter(m => m.id !== this.selectedModele?.id);
          this.successMessage = 'Modèle supprimé avec succès!';
          this.isLoading = false;
          this.closeDeleteModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.errorMessage = 'Erreur lors de la suppression du modèle. Il est peut-être utilisé par des véhicules.';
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
    this.formData = {
      designation: '',
      marque: 'TOYOTA',
      pays_origine: '',
      type_vehicule: 'BERLINE'
    };
    this.errors = {};
  }

  /**
   * Retourne la couleur du badge pour une marque donnée
   * Utilisé pour la coloration visuelle dans le tableau
   * @param marque La marque du véhicule
   * @returns Couleur du badge ('success', 'info', 'warning', 'error')
   */
  getMarqueBadgeColor(marque: string): 'success' | 'info' | 'warning' | 'error' {
    const colors: { [key: string]: 'success' | 'info' | 'warning' | 'error' } = {
      'TOYOTA': 'success',
      'MERCEDES': 'info'
    };
    return colors[marque] || 'info';
  }

  /**
   * Retourne la couleur du badge pour un type de véhicule donné
   * Utilisé pour la coloration visuelle dans le tableau
   * @param type Le type de véhicule
   * @returns Couleur du badge ('success', 'info', 'warning', 'error')
   */
  getTypeBadgeColor(type: string): 'success' | 'info' | 'warning' | 'error' {
    const colors: { [key: string]: 'success' | 'info' | 'warning' | 'error' } = {
      'BERLINE': 'success',
      'SUV': 'info',
      'PICKUP': 'warning',
      'UTILITAIRE': 'warning'
    };
    return colors[type] || 'info';
  }
}
