import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VidangeService, Vidange, VidangePayload } from '../../shared/services/vidange.service';
import { VehiculeService, Vehicule } from '../../shared/services/vehicule.service';
import { ConducteurService, Conducteur } from '../../shared/services/conducteur.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { BadgeComponent } from '../../shared/components/ui/badge/badge.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';
import { FormFieldComponent } from '../../shared/components/ui/form-field/form-field.component';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-vidanges',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    PageBreadcrumbComponent,
    ComponentCardComponent,
   // BadgeComponent,
    ModalComponent,
    FormFieldComponent
  ],
  templateUrl: './vidanges.component.html',
  styles: ``
})
export class VidangesComponent implements OnInit, OnDestroy {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  /**  Liste complète des vidanges chargées de l'API */
  vidanges: Vidange[] = [];
  
  /**  Liste des véhicules disponibles */
  vehicules: Vehicule[] = [];
  
  /**  Liste des conducteurs disponibles */
  conducteurs: Conducteur[] = [];
  
  /** Indicateur de chargement (pour afficher un spinner) */
  isLoading: boolean = false;
  
  /**  Message d'erreur global */
  errorMessage: string = '';

  /**  Message de succès */
  successMessage: string = '';
  
  // Propriétés de tri
  sortColumn: string = 'date_vidange';
  sortDirection: 'asc' | 'desc' = 'desc';
  
  /** 🔍 Terme de recherche entré par l'utilisateur */
  searchTerm: string = '';
  
  /** 🚗 Filtre par véhicule sélectionné (0 = tous les véhicules) */
  selectedVehiculeFilter: number = 0;
  
  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  /**  Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /**  Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /**  Flag pour savoir si on est en mode édition ou création */
  isEditMode: boolean = false;
  
  /**  La vidange actuellement sélectionnée (pour édition/suppression) */
  selectedVidange: Vidange | null = null;
  
  // ============================================================
  //  DONNÉES DU FORMULAIRE
  // ============================================================
  /**  Objet formulaire - contient les données saisies par l'utilisateur */
  formData: Partial<VidangePayload> = {
    vehicule: 0,
    conducteur: 0,
    date_vidange: '',
    kilometrage_vidange: 0,
    kilometrage_a_effectuer: 5000,
    type_huile: ''
  };
  
  // ============================================================
  //  GESTION DES ERREURS
  // ============================================================
  /**  Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};

  // ============================================================
  //  UNSUBSCRIBE MANAGEMENT
  // ============================================================
  /** 🔌 Subject pour gérer les unsubscribe de manière centralisée */
  private destroy$ = new Subject<void>();

  constructor(
    private vidangeService: VidangeService,
    private vehiculeService: VehiculeService,
    private conducteurService: ConducteurService
  ) {}

  ngOnInit() {
    //  Au chargement du composant, charger la liste des vidanges et les données de référence
    this.loadVidanges();
    this.loadVehiculesEtConducteurs();
  }

  ngOnDestroy() {
    //  Nettoyer tous les subscriptions
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================
  /**
   *  Charge les véhicules et conducteurs en parallèle
   * Utilise forkJoin pour charger les deux listes simultanément
   */
  loadVehiculesEtConducteurs() {
    forkJoin({
      vehicules: this.vehiculeService.getAll(),
      conducteurs: this.conducteurService.getAll()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.vehicules = data.vehicules;
          this.conducteurs = data.conducteurs;
          console.log('✅ Véhicules chargés:', this.vehicules.length);
          console.log('✅ Conducteurs chargés:', this.conducteurs.length);
        },
        error: (error) => {
          console.error('❌ Erreur lors du chargement des données de référence:', error);
          this.errorMessage = 'Impossible de charger les véhicules et conducteurs.';
        }
      });
  }

  /**
   * �📡 Charge toutes les vidanges depuis l'API Django
   * Utilise des Observables avec RxJS
   */
  loadVidanges() {
    this.isLoading = true;
    this.errorMessage = '';

    this.vidangeService.getVidanges()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          console.log(' Données reçues de l\'API:', data);
          
          // Vérifier que data est bien un tableau
          if (Array.isArray(data)) {
            this.vidanges = data;
          } else {
            console.error(' Les données reçues ne sont pas un tableau:', data);
            this.vidanges = [];
            this.errorMessage = 'Format de données invalide';
          }
          
          this.isLoading = false;
          console.log(' Vidanges chargées:', this.vidanges.length, 'vidanges');
        },
        error: (error) => {
          console.error(' Erreur lors du chargement:', error);
          this.errorMessage = 'Impossible de charger les vidanges.';
          this.vidanges = []; // S'assurer que c'est un tableau vide
          this.isLoading = false;
        }
      });
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================
  /**
   * Filtre les vidanges en fonction du terme de recherche et du véhicule sélectionné
   * Recherche dans: type_huile, immatriculation véhicule, nom conducteur, date
   * @returns Liste filtrée et triée des vidanges
   */
  get filteredVidanges(): Vidange[] {
    let filtered = [...this.vidanges];
    
    // Filtre par véhicule sélectionné
    const vehiculeFilterId = Number(this.selectedVehiculeFilter);
    if (vehiculeFilterId > 0) {
      filtered = filtered.filter(v => v.vehicule === vehiculeFilterId);
    }
    
    // Filtre par terme de recherche
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(v =>
        (v.type_huile?.toLowerCase().includes(term) || false) ||
        // (this.getVehiculeLabel(v.vehicule).toLowerCase().includes(term) || false) || // Désactivé: redondant avec le filtre select véhicule
        (this.getConducteurLabel(v.conducteur).toLowerCase().includes(term) || false) ||
        (v.date_vidange?.includes(term) || false)
      );
    }
    
    return this.sortData(filtered);
  }

  sortData(data: Vidange[]): Vidange[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'date_vidange':
          comparison = new Date(a.date_vidange).getTime() - new Date(b.date_vidange).getTime();
          break;
        case 'vehicule':
          comparison = this.getVehiculeLabel(a.vehicule).localeCompare(this.getVehiculeLabel(b.vehicule));
          break;
        case 'kilometrage_vidange':
          comparison = (a.kilometrage_vidange || 0) - (b.kilometrage_vidange || 0);
          break;
        case 'type_huile':
          comparison = (a.type_huile || '').localeCompare(b.type_huile || '');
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
      this.sortDirection = 'desc';
    }
  }

  // ============================================================
  //  GESTION DES MODALES
  // ============================================================
  /**
   *  Ouvre la modale de création d'une nouvelle vidange
   */
  openCreateModal() {
    this.isEditMode = false;
    this.selectedVidange = null;
    this.resetForm();
    this.errors = {};
    this.showModal = true;
  }

  /**
   *  Ouvre la modale d'édition d'une vidange existante
   * @param vidange La vidange à éditer
   */
  openEditModal(vidange: Vidange) {
    this.isEditMode = true;
    this.selectedVidange = vidange;
    this.formData = {
      vehicule: vidange.vehicule,
      conducteur: vidange.conducteur,
      date_vidange: vidange.date_vidange,
      kilometrage_vidange: vidange.kilometrage_vidange,
      kilometrage_a_effectuer: vidange.kilometrage_a_effectuer,
      type_huile: vidange.type_huile
    };
    this.errors = {};
    this.showModal = true;
  }

  /**
   *  Ferme la modale de création/édition et réinitialise le formulaire
   */
  closeModal() {
    this.showModal = false;
    this.resetForm();
    this.errors = {};
  }

  /**
   * Ouvre la modale de confirmation avant suppression
   * @param vidange La vidange à supprimer
   */
  openDeleteModal(vidange: Vidange) {
    this.selectedVidange = vidange;
    this.showDeleteModal = true;
  }

  /**
   *  Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedVidange = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================
  /**
   *  Valide tous les champs du formulaire
   * Vérifie: vehicule, conducteur, date_vidange, kilometrage_vidange, type_huile
   * @returns true si valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};
    
    // Validation du véhicule
    if (!this.formData.vehicule || this.formData.vehicule <= 0) {
      this.errors['vehicule'] = 'Le véhicule est requis';
    }
    
    // Validation du conducteur
    if (!this.formData.conducteur || this.formData.conducteur <= 0) {
      this.errors['conducteur'] = 'Le conducteur est requis';
    }
    
    // Validation de la date de vidange
    if (!this.formData.date_vidange?.trim()) {
      this.errors['date_vidange'] = 'La date de vidange est requise';
    } else if (!this.isEditMode && this.formData.vehicule) {
      // Vérifier que la date n'est pas antérieure à la dernière vidange
      const vehiculeId = Number(this.formData.vehicule);
      const derniereVidange = this.getDerniereVidange(vehiculeId);
      if (derniereVidange) {
        const dateNouvelle = new Date(this.formData.date_vidange);
        const dateDerniere = new Date(derniereVidange.date_vidange);
        if (dateNouvelle < dateDerniere) {
          this.errors['date_vidange'] = `La date ne peut pas être antérieure à la dernière vidange (${derniereVidange.date_vidange})`;
        }
      }
    }
    
    // Validation du kilométrage de vidange
    if (this.formData.kilometrage_vidange === undefined || this.formData.kilometrage_vidange < 0) {
      this.errors['kilometrage_vidange'] = 'Le kilométrage de vidange est requis et doit être positif';
    } else if (!this.isEditMode && this.formData.vehicule) {
      // Vérifier uniquement en mode création (pas en édition)
      const vehiculeId = Number(this.formData.vehicule);
      const derniereVidange = this.getDerniereVidange(vehiculeId);
      if (derniereVidange) {
        const kmProchain = this.getKilometrageProchain(derniereVidange);
        if (this.formData.kilometrage_vidange < kmProchain) {
          this.errors['kilometrage_vidange'] = `Le kilométrage doit atteindre au moins ${kmProchain} km (kilométrage prévu pour la prochaine vidange)`;
        }
      }
    }
    
    // Validation du kilométrage à effectuer
    if (this.formData.kilometrage_a_effectuer === undefined || this.formData.kilometrage_a_effectuer <= 0) {
      this.errors['kilometrage_a_effectuer'] = 'Le kilométrage à effectuer doit être supérieur à 0';
    }
    
    // Validation du type d'huile
    if (!this.formData.type_huile?.trim()) {
      this.errors['type_huile'] = 'Le type d\'huile est requis';
    }
    
    return Object.keys(this.errors).length === 0;
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================
  /**
   * Sauvegarde une vidange (création ou édition)
   * En CRÉATION: envoie POST à l'API Django
   * En ÉDITION: envoie PUT à l'API Django
   */
  saveVidange() {
    // Validation obligatoire
    if (!this.validateForm()) {
      console.log('Validation echouee, erreurs:', this.errors);
      return;
    }
    // Des logs pour debug
    console.log('=== DEBUT SAVE VIDANGE ===');
    console.log('isEditMode:', this.isEditMode);
    console.log('Donnees formulaire:', this.formData);

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.isEditMode && this.selectedVidange?.id) {
      //  MODE ÉDITION - PUT request
      // Calculer le kilométrage prochain avant l'envoi
      const kmVidange = Number(this.formData.kilometrage_vidange) || 0;
      const kmAEffectuer = Number(this.formData.kilometrage_a_effectuer) || 0;
      
      const payload: VidangePayload = {
        ...this.formData as VidangePayload,
        kilometrage_prochain: kmVidange + kmAEffectuer
      };
      
      console.log('Payload modification envoye au backend:', payload);
      
      this.vidangeService.updateVidange(this.selectedVidange.id, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedVidange) => {
            // Mettre à jour la liste locale
            const index = this.vidanges.findIndex(v => v.id === updatedVidange.id);
            if (index !== -1) {
              this.vidanges[index] = updatedVidange;
            }
            this.successMessage = ' Vidange modifiée avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Vidange mise à jour:', updatedVidange);
          },
          error: (error) => {
            console.error('Erreur lors de la modification:', error);
            if (error.error && typeof error.error === 'object') {
              console.error('Details erreur:', error.error);
              const errorMessages = Object.entries(error.error)
                .map(([key, value]: [string, any]) => key + ': ' + value)
                .join(', ');
              this.errorMessage = 'Erreur: ' + errorMessages;
            } else {
              this.errorMessage = 'Erreur lors de la modification de la vidange';
            }
            this.isLoading = false;
          }
        });
    } else {
      //  MODE CRÉATION - POST request
      // Calculer le kilométrage prochain avant l'envoi
      const kmVidange = Number(this.formData.kilometrage_vidange) || 0;
      const kmAEffectuer = Number(this.formData.kilometrage_a_effectuer) || 0;
      
      const payload: VidangePayload = {
        ...this.formData as VidangePayload,
        kilometrage_prochain: kmVidange + kmAEffectuer
      };
      
      console.log('Payload envoye au backend:', payload);
      
      this.vidangeService.createVidange(payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (newVidange) => {
            // Ajouter à la liste locale
            this.vidanges.push(newVidange);
            this.successMessage = ' Vidange créée avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Vidange créée:', newVidange);
          },
          error: (error) => {
            console.error('Erreur lors de la creation:', error);
            if (error.error && typeof error.error === 'object') {
              console.error('Details erreur:', error.error);
              const errorMessages = Object.entries(error.error)
                .map(([key, value]: [string, any]) => key + ': ' + value)
                .join(', ');
              this.errorMessage = 'Erreur: ' + errorMessages;
            } else {
              this.errorMessage = 'Erreur lors de la creation de la vidange';
            }
            this.isLoading = false;
          }
        });
    }
  }

  /**
   *  Supprime une vidange de la liste
   * Confirmation requise via modale
   */
  deleteVidange() {
    if (this.selectedVidange?.id) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.vidangeService.deleteVidange(this.selectedVidange.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            // Retirer de la liste locale
            this.vidanges = this.vidanges.filter(v => v.id !== this.selectedVidange?.id);
            this.successMessage = ' Vidange supprimée avec succès!';
            this.isLoading = false;
            this.closeDeleteModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Vidange supprimée');
          },
          error: (error) => {
            console.error(' Erreur lors de la suppression:', error);
            this.errorMessage = ' Erreur lors de la suppression de la vidange';
            this.isLoading = false;
          }
        });
    }
  }

  // ============================================================
  //  UTILITAIRES
  // ============================================================
  /**
   *  Obtenir le label d'affichage d'un véhicule
   * Format: "IMMATRICULATION - MARQUE DESIGNATION"
   * @param vehiculeId ID du véhicule
   * @returns Label formaté du véhicule
   */
  getVehiculeLabel(vehiculeId: number): string {
    const vehicule = this.vehicules.find(v => v.id === vehiculeId);
    if (vehicule) {
      return `${vehicule.immatriculation} - ${vehicule.modele_info || 'Véhicule'}`;
    }
    return 'Véhicule #' + vehiculeId;
  }
  
  /**
   * Compte le nombre de vidanges pour un véhicule donné
   * @param vehiculeId ID du véhicule
   * @returns Nombre de vidanges
   */
  getVidangeCountForVehicule(vehiculeId: number): number {
    return this.vidanges.filter(v => v.vehicule === vehiculeId).length;
  }

  /**
   * Obtient le véhicule sélectionné dans le formulaire
   * @returns Le véhicule sélectionné ou null
   */
  get selectedVehicule(): Vehicule | null {
    if (this.formData.vehicule) {
      const vehiculeId = Number(this.formData.vehicule);
      return this.vehicules.find(v => v.id === vehiculeId) || null;
    }
    return null;
  }

  /**
   * Obtient la dernière vidange effectuée pour un véhicule donné
   * @param vehiculeId ID du véhicule
   * @returns La dernière vidange ou null
   */
  getDerniereVidange(vehiculeId: number): Vidange | null {
    const numVehiculeId = Number(vehiculeId);
    if (!numVehiculeId || numVehiculeId === 0) {
      return null;
    }
    
    const vidangesVehicule = this.vidanges
      .filter(v => v.vehicule === numVehiculeId)
      .sort((a, b) => new Date(b.date_vidange).getTime() - new Date(a.date_vidange).getTime());
    
    console.log('Vidanges pour vehicule', numVehiculeId, ':', vidangesVehicule);
    const derniere = vidangesVehicule.length > 0 ? vidangesVehicule[0] : null;
    console.log('Derniere vidange:', derniere);
    
    return derniere;
  }

  /**
   * Calcule le kilométrage prochain pour une vidange
   * @param vidange La vidange
   * @returns Le kilométrage prochain calculé
   */
  getKilometrageProchain(vidange: Vidange): number {
    return vidange.kilometrage_prochain || (vidange.kilometrage_vidange + vidange.kilometrage_a_effectuer);
  }

  /**
   *  Obtenir le label du type de carburant
   * @param carburant Code du carburant
   * @returns Label du carburant
   */
  getCarburantLabel(carburant: string): string {
    const labels: { [key: string]: string } = {
      'ESS': 'Essence',
      'DIE': 'Diesel',
      'HYB': 'Hybride'
    };
    return labels[carburant] || carburant;
  }

  /**
   *  Obtenir le label d'affichage d'un conducteur
   * Format: "PRENOM NOM"
   * @param conducteurId ID du conducteur
   * @returns Label formaté du conducteur
   */
  getConducteurLabel(conducteurId: number): string {
    const conducteur = this.conducteurs.find(c => c.id === conducteurId);
    if (conducteur) {
      return `${conducteur.prenom} ${conducteur.nom}`;
    }
    return 'Conducteur #' + conducteurId;
  }

  /**
   *  Réinitialise le formulaire à ses valeurs par défaut
   */
  private resetForm() {
    this.formData = {
      vehicule: 0,
      conducteur: 0,
      date_vidange: '',
      kilometrage_vidange: 0,
      kilometrage_a_effectuer: 5000,
      type_huile: ''
    };
    this.errors = {};
  }

  /**
   * Gestionnaire de changement pour le filtre de véhicule
   * Convertit la valeur string en number
   */
  onVehiculeFilterChange(value: any) {
    this.selectedVehiculeFilter = Number(value);
    console.log('🚗 Filtre véhicule changé:', this.selectedVehiculeFilter, 'Type:', typeof this.selectedVehiculeFilter);
    console.log('📊 Vidanges filtrées:', this.filteredVidanges.length);
  }
}
