import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VehiculeService, Vehicule } from '../../shared/services/vehicule.service';
import { ModeleService, Modele } from '../../shared/services/modele.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { BadgeComponent } from '../../shared/components/ui/badge/badge.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';
import { FormFieldComponent } from '../../shared/components/ui/form-field/form-field.component';

/**
 * Composant de gestion des véhicules du parc automobile
 * Permet de créer, afficher, modifier et supprimer des véhicules
 * Gère également le filtrage par disponibilité
 */
@Component({
  selector: 'app-vehicules',
  standalone: true,
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, ComponentCardComponent, BadgeComponent, ModalComponent, FormFieldComponent],
  templateUrl: './vehicules.component.html',
  styles: ``
})
export class VehiculesComponent implements OnInit {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  
  /** Liste complète des véhicules chargés depuis l'API */
  vehicules: Vehicule[] = [];
  
  /** Liste des modèles disponibles pour le formulaire */
  modeles: Modele[] = [];
  
  /** Terme de recherche saisi par l'utilisateur */
  searchTerm: string = '';
  
  /** Indicateur de chargement (affiche un spinner pendant les requêtes) */
  isLoading: boolean = false;

  /** Filtre de disponibilité */
  filterDisponibilite: 'tous' | 'disponibles' | 'indisponibles' = 'tous';

  /** Colonne de tri actuelle */
  sortColumn: string = 'date_creation';
  
  /** Direction du tri (asc = ascendant, desc = descendant) */
  sortDirection: 'asc' | 'desc' = 'desc';

  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  
  /** Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /** Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /** Flag pour savoir si on est en mode édition (true) ou création (false) */
  isEditMode: boolean = false;
  
  /** Véhicule actuellement sélectionné pour édition ou suppression */
  selectedVehicule: Vehicule | null = null;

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
  

  /** Objet contenant les données du formulaire d'ajout/édition */
  formData: any = {
    immatriculation: '',
    kilometrage_actuel: 0,
    mise_en_circulation: '',
    carburant: 'DIE',
    modele_id: 0,
    estDisponibilite: true,
    date_visite: '',
    date_vidange: ''
  };

  /** Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};

  constructor(
    private vehiculeService: VehiculeService,
    private modeleService: ModeleService
  ) {}

  /**
   * Méthode de cycle de vie Angular - exécutée au chargement du composant
   * Charge la liste des véhicules et des modèles depuis l'API
   */
  ngOnInit() {
    this.loadModeles();
    this.loadData();
  }

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================

  /**
   * Charge tous les modèles disponibles depuis l'API
   * Nécessaire pour le select du formulaire
   */
  loadModeles() {
    this.modeleService.getAll().subscribe({
      next: (data) => {
        this.modeles = data;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des modèles:', error);
      }
    });
  }

  /**
   * Charge les véhicules depuis l'API Django selon le filtre sélectionné
   * Gère les états de chargement et les erreurs
   */
  loadData() {
    this.isLoading = true;
    this.errorMessage = '';
    
    // Charger selon le filtre sélectionné
    let observable;
    switch(this.filterDisponibilite) {
      case 'disponibles':
        observable = this.vehiculeService.getDisponibles();
        break;
      case 'indisponibles':
        observable = this.vehiculeService.getIndisponibles();
        break;
      default:
        observable = this.vehiculeService.getAll();
    }

    observable.subscribe({
      next: (data) => {
        this.vehicules = data;
        console.log('Véhicules chargés:', data);
        if (data && data.length > 0) {
          console.log('Premier véhicule complet:', JSON.stringify(data[0], null, 2));
          console.log('Carburant du premier véhicule:', data[0]?.carburant);
        }
        console.log('date_visite du premier:', data[0]?.date_visite);
        console.log('date_vidange du premier:', data[0]?.date_vidange);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des véhicules:', error);
        this.errorMessage = 'Impossible de charger les véhicules. Veuillez réessayer plus tard.';
        this.isLoading = false;
      }
    });
  }

  /**
   * Recharge les données lorsque le filtre de disponibilité change
   */
  onFilterChange() {
    this.loadData();
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================

  /**
   * Getter qui filtre les véhicules en fonction du terme de recherche
   * Recherche dans: immatriculation
   * @returns Liste filtrée des véhicules
   */
  get filtered() {
    let result = this.vehicules;
    
    if (this.searchTerm) {
      result = result.filter(v =>
        v.immatriculation.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
    
    return this.sortData(result);
  }

  /**
   * Trie les données selon la colonne et la direction
   */
  sortData(data: Vehicule[]): Vehicule[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'immatriculation':
          comparison = a.immatriculation.localeCompare(b.immatriculation);
          break;
        case 'modele':
          comparison = (a.modele_info || '').localeCompare(b.modele_info || '');
          break;
        case 'disponibilite':
          comparison = (a.estDisponibilite ? 1 : 0) - (b.estDisponibilite ? 1 : 0);
          break;
        case 'date_creation':
          const dateA = a.date_creation ? new Date(a.date_creation).getTime() : 0;
          const dateB = b.date_creation ? new Date(b.date_creation).getTime() : 0;
          comparison = dateA - dateB;
          break;
        default:
          comparison = 0;
      }

      return this.sortDirection === 'asc' ? comparison : -comparison;
    });
  }

  /**
   * Change le tri ou inverse la direction si la même colonne est cliquée
   */
  changeSortColumn(column: string) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
  }

  // ============================================================
  //  GESTION DES MODALES
  // ============================================================

  /**
   * Ouvre la modale de création d'un nouveau véhicule
   * Réinitialise le formulaire avec des valeurs par défaut
   */
  openCreateModal() {
    this.isEditMode = false;
    this.resetForm();
    this.showModal = true;
  }

  /**
   * Ouvre la modale en mode édition
   * Charge les détails complets du véhicule avant d'éditer
   * @param vehicule Le véhicule à modifier (version liste simplifiée)
   */
  openEditModal(vehicule: Vehicule) {
    console.log('=== DÉBUT ÉDITION ===');
    console.log('Véhicule depuis liste:', JSON.stringify(vehicule, null, 2));
    
    // Toujours charger les détails complets depuis l'API
    // car la liste ne contient pas tous les champs nécessaires
    if (vehicule.id) {
      this.isLoading = true;
      this.vehiculeService.getById(vehicule.id).subscribe({
        next: (detailedVehicule) => {
          console.log('Véhicule détaillé depuis API:', JSON.stringify(detailedVehicule, null, 2));
          this.prepareEditForm(detailedVehicule);
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Erreur lors du chargement des détails:', error);
          this.errorMessage = 'Impossible de charger les détails du véhicule';
          this.isLoading = false;
        }
      });
    }
  }

  /**
   * Prépare le formulaire d'édition avec les données complètes du véhicule
   * @param vehicule Le véhicule avec TOUS les champs
   */
  private prepareEditForm(vehicule: Vehicule) {
    console.log('Préparation du formulaire...');
    console.log('Véhicule reçu:', JSON.stringify(vehicule, null, 2));
    
    this.isEditMode = true;
    this.selectedVehicule = vehicule;
    
    // Extraire l'ID du modèle - le backend renvoie un objet modele
    let modeleId: number = 0;
    if (typeof vehicule.modele === 'object' && vehicule.modele !== null) {
      modeleId = (vehicule.modele as any).id || 0;
    } else if (typeof vehicule.modele === 'number') {
      modeleId = vehicule.modele;
    }
    
    console.log('modeleId extrait:', modeleId);
    
    // Remplir formData avec modele_id comme attendu par le backend
    // Note: Conversion en string car le select HTML utilise [value] qui retourne des strings
    this.formData = {
      id: vehicule.id,
      immatriculation: vehicule.immatriculation,
      kilometrage_actuel: vehicule.kilometrage_actuel,
      mise_en_circulation: vehicule.mise_en_circulation,
      carburant: vehicule.carburant || 'DIE',
      modele_id: String(modeleId),  // Convertir en string pour le binding avec le select
      estDisponibilite: vehicule.estDisponibilite,
      date_visite: vehicule.date_visite || '',
      date_vidange: vehicule.date_vidange || ''
    };
    
    console.log('formData préparé:', JSON.stringify(this.formData, null, 2));
    console.log('=== FIN ÉDITION ===');
    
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
   * @param vehicule Le véhicule à supprimer
   */
  openDeleteModal(vehicule: Vehicule) {
    this.selectedVehicule = vehicule;
    this.showDeleteModal = true;
  }

  /**
   * Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedVehicule = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================

  /**
   * Valide les champs du formulaire
   * Vérifie: immatriculation, kilométrage, date de mise en circulation, modèle
   * @returns true si le formulaire est valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};
    
    if (!this.formData.immatriculation.trim()) {
      this.errors['immatriculation'] = 'Immatriculation requise';
    }
    
    if (this.formData.kilometrage_actuel < 0) {
      this.errors['kilometrage_actuel'] = 'Le kilométrage doit être positif';
    }
    
    if (!this.formData.mise_en_circulation) {
      this.errors['mise_en_circulation'] = 'Date de mise en circulation requise';
    }
    
    if (!this.formData.carburant) {
      this.errors['carburant'] = 'Type de carburant requis';
    }
    
    if (!this.formData.modele_id || this.formData.modele_id === '' || this.formData.modele_id === '0') {
      this.errors['modele_id'] = 'Veuillez sélectionner un modèle';
    }
    
    return Object.keys(this.errors).length === 0;
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================

  /**
   * Sauvegarde un véhicule (création ou modification)
   * En MODE CRÉATION: envoie POST à l'API Django
   * En MODE ÉDITION: envoie PUT à l'API Django
   */
  saveData() {
    // Validation obligatoire avant envoi
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Nettoyer les données selon le schema.json
    const cleanData: any = {
      immatriculation: this.formData.immatriculation,
      kilometrage_actuel: Number(this.formData.kilometrage_actuel),
      mise_en_circulation: this.formData.mise_en_circulation,
      carburant: this.formData.carburant,
      modele_id: Number(this.formData.modele_id),  // Conversion explicite en nombre
      estDisponibilite: this.formData.estDisponibilite
    };
    
    // Ajouter les champs optionnels seulement s'ils ont une valeur
    if (this.formData.date_visite) {
      cleanData.date_visite = this.formData.date_visite;
    }
    if (this.formData.date_vidange) {
      cleanData.date_vidange = this.formData.date_vidange;
    }

    console.log('===== DEBUG SAUVEGARDE =====');
    console.log('Données à envoyer:', JSON.stringify(cleanData, null, 2));
    console.log('Type de modele_id:', typeof cleanData.modele_id);
    console.log('Valeur de modele_id:', cleanData.modele_id);
    console.log('Type de carburant:', typeof cleanData.carburant);
    console.log('Valeur de carburant:', cleanData.carburant);
    console.log('Mode édition:', this.isEditMode);
    console.log('ID véhicule:', this.selectedVehicule?.id);
    console.log('===========================');

    if (this.isEditMode && this.selectedVehicule?.id) {
      // MODE ÉDITION - Mise à jour d'un véhicule existant
      this.vehiculeService.update(this.selectedVehicule.id, cleanData).subscribe({
        next: (updated) => {
          console.log('Véhicule mis à jour reçu du backend:', updated);
          console.log('Carburant reçu:', updated.carburant);
          // Mettre à jour la liste locale avec les nouvelles données
          const index = this.vehicules.findIndex(v => v.id === updated.id);
          if (index !== -1) {
            this.vehicules[index] = updated;
          }
          this.successMessage = 'Véhicule modifié avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la modification:', error);
          console.error('Détails de l\'erreur:', error.error);
          console.error('Status:', error.status);
          console.error('Message:', error.message);
          
          // Afficher le message d'erreur spécifique du backend si disponible
          if (error.error && typeof error.error === 'object') {
            const errorMessages = Object.entries(error.error)
              .map(([key, value]) => `${key}: ${value}`)
              .join(', ');
            this.errorMessage = `Erreur: ${errorMessages}`;
          } else if (error.error) {
            this.errorMessage = `Erreur: ${error.error}`;
          } else {
            this.errorMessage = 'Erreur lors de la modification du véhicule';
          }
          this.isLoading = false;
        }
      });
    } else {
      // MODE CRÉATION - Ajout d'un nouveau véhicule
      this.vehiculeService.create(cleanData).subscribe({
        next: (newVehicule) => {
          console.log('Nouveau véhicule créé reçu du backend:', newVehicule);
          console.log('Carburant reçu:', newVehicule.carburant);
          // Ajouter le nouveau véhicule à la liste locale
          this.vehicules.push(newVehicule);
          this.successMessage = 'Véhicule créé avec succès!';
          this.isLoading = false;
          this.closeModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la création:', error);
          console.error('Détails de l\'erreur:', error.error);
          console.error('Status:', error.status);
          
          // Afficher le message d'erreur spécifique du backend si disponible
          if (error.error && typeof error.error === 'object') {
            const errorMessages = Object.entries(error.error)
              .map(([key, value]) => `${key}: ${value}`)
              .join(', ');
            this.errorMessage = `Erreur: ${errorMessages}`;
          } else if (error.error) {
            this.errorMessage = `Erreur: ${error.error}`;
          } else {
            this.errorMessage = 'Erreur lors de la création du véhicule';
          }
          this.isLoading = false;
        }
      });
    }
  }

  /**
   * Supprime un véhicule de la base de données
   * : La suppression peut échouer si le véhicule est utilisé par des missions, vidanges, etc.
   * (protection au niveau du backend Django)
   */
  deleteData() {
    if (this.selectedVehicule?.id) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.vehiculeService.delete(this.selectedVehicule.id).subscribe({
        next: () => {
          // Retirer le véhicule de la liste locale
          this.vehicules = this.vehicules.filter(v => v.id !== this.selectedVehicule?.id);
          this.successMessage = 'Véhicule supprimé avec succès!';
          this.isLoading = false;
          this.closeDeleteModal();
          // Masquer le message après 3 secondes
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.errorMessage = 'Erreur lors de la suppression du véhicule. Il est peut-être utilisé par des missions ou des maintenances.';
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
      immatriculation: '',
      kilometrage_actuel: 0,
      mise_en_circulation: '',
      carburant: 'DIE',
      modele_id: '',  // String vide pour correspondre au select
      estDisponibilite: true,
      date_visite: '',
      date_vidange: ''
    };
    this.errors = {};
  }

  /**
   * Retourne le nom complet du carburant pour affichage
   * @param carburant Le code du carburant (ESS, DIE, HYB)
   * @returns Le nom complet du carburant
   */
  getCarburantLabel(carburant: string): string {
    const labels: { [key: string]: string } = {
      'ESS': 'ESSENCE',
      'DIE': 'DIESEL',
      'HYB': 'HYBRIDE'
    };
    return labels[carburant] || carburant;
  }

  /**
   * Retourne la couleur du badge pour un type de carburant donné
   * Utilisé pour la coloration visuelle dans le tableau
   * @param carburant Le type de carburant
   * @returns Couleur du badge ('success', 'info', 'warning', 'error')
   */
  getCarburantBadgeColor(carburant: string): 'success' | 'info' | 'warning' | 'error' {
    const colors: { [key: string]: 'success' | 'info' | 'warning' | 'error' } = {
      'ESS': 'info',
      'DIE': 'warning',
      'HYB': 'success'
    };
    return colors[carburant] || 'info';
  }

  /**
   * Retourne la couleur du badge pour la disponibilité
   * paramettre disponible État de disponibilité
   * retourne  Couleur du badge ('success' ou 'error')
   */
  getDisponibilityBadgeColor(disponible: boolean): 'success' | 'error' {
    return disponible ? 'success' : 'error';
  }

  /**
   * Retourne le nom complet du modèle pour affichage
   * paramettre vehicule Le véhicule dont on veut afficher le modèle
   * retourne Nom du modèle ou '-' si non disponible
   */
  getModeleLabel(vehicule: Vehicule): string {
    // Priorité 1: Utiliser modele_info (chaîne formatée renvoyée par le backend)
    if (vehicule.modele_info) {
      console.log('Utilisation de modele_info pour le véhicule ID', vehicule.id, ':', vehicule.modele_info);
      return vehicule.modele_info;
    }
    
    // Priorité 2: Si modele est un objet (retourné après update)
    if (typeof vehicule.modele === 'object' && vehicule.modele !== null) {
      const modeleObj = vehicule.modele as any;
      return `${modeleObj.marque} - ${modeleObj.designation}`;
    }
    
    // Priorité 3: Chercher dans la liste des modèles chargés si modele est un ID
    if (typeof vehicule.modele === 'number') {
      const modele = this.modeles.find(m => m.id === vehicule.modele);
      if (modele) {
        return `${modele.marque} ${modele.designation}`;
      }
    }
    
    // Si rien n'est trouvé
    return '-';
  }
  }

