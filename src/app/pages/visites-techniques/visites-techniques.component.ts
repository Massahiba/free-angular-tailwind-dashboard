import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VisiteTechniqueService, VisiteTechnique, VisiteTechniquePayload } from '../../shared/services/visite-technique.service';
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
  selector: 'app-visites-techniques',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    PageBreadcrumbComponent,
    //BadgeComponent,
    ComponentCardComponent,
    ModalComponent,
    FormFieldComponent
  ],
  templateUrl: './visites-techniques.component.html',
  styles: ``
})
export class VisistesTechniquesComponent implements OnInit, OnDestroy {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  /** Liste complète des visites techniques chargées de l'API */
  visites: VisiteTechnique[] = [];
  
  /**  Liste des véhicules disponibles */
  vehicules: Vehicule[] = [];
  
  /**  Liste des conducteurs disponibles */
  conducteurs: Conducteur[] = [];
  
  /**  Indicateur de chargement (pour afficher un spinner) */
  isLoading: boolean = false;
  
  /**  Message d'erreur global */
  errorMessage: string = '';

  /**  Message de succès */
  successMessage: string = '';
  
  // Propriétés de tri
  sortColumn: string = 'date_visite';
  sortDirection: 'asc' | 'desc' = 'desc';
  
  /**  Terme de recherche entré par l'utilisateur */
  searchTerm: string = '';
  
  /**  Filtre par véhicule sélectionné (0 = tous les véhicules) */
  selectedVehiculeFilter: number = 0;  
  /**  Filtre par statut de visite ('all' = toutes) */
  selectedStatutFilter: string = 'all';  
  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  /**  Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /** Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /**  Flag pour savoir si on est en mode édition ou création */
  isEditMode: boolean = false;
  
  /**  La visite actuellement sélectionnée (pour édition/suppression) */
  selectedVisite: VisiteTechnique | null = null;
  
  // ============================================================
  //  DONNÉES DU FORMULAIRE
  // ============================================================
  /**  Objet formulaire - contient les données saisies par l'utilisateur */
  formData: Partial<VisiteTechniquePayload> = {
    vehicule: 0,
    conducteur: 0,
    date_visite: '',
    observation: ''
  };
  
  // ============================================================
  //  GESTION DES ERREURS
  // ============================================================
  /**  Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};
  /**  Fichier PDF sélectionné pour l'upload */
  selectedFile: File | null = null;
  /**  URL temporaire pour prévisualiser le fichier sélectionné */
  selectedFileUrl: string | null = null;
  // ============================================================
  //  UNSUBSCRIBE MANAGEMENT
  // ============================================================
  /**  Subject pour gérer les unsubscribe de manière centralisée */
  private destroy$ = new Subject<void>();

  constructor(
    private visiteService: VisiteTechniqueService,
    private vehiculeService: VehiculeService,
    private conducteurService: ConducteurService
  ) {}

  ngOnInit() {
    //  Au chargement du composant, charger la liste des visites et les données de référence
    this.loadVisites();
    this.loadVehiculesEtConducteurs();
  }

  ngOnDestroy() {
    //  Nettoyer l'URL temporaire si elle existe
    if (this.selectedFileUrl) {
      URL.revokeObjectURL(this.selectedFileUrl);
    }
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
          console.log(' Véhicules chargés:', this.vehicules.length);
          console.log(' Conducteurs chargés:', this.conducteurs.length);
        },
        error: (error) => {
          console.error(' Erreur lors du chargement des données de référence:', error);
          this.errorMessage = 'Impossible de charger les véhicules et conducteurs.';
        }
      });
  }

  /**
   *  Charge toutes les visites techniques depuis l'API Django
   * Utilise des Observables avec RxJS
   */
  loadVisites() {
    this.isLoading = true;
    this.errorMessage = '';

    this.visiteService.getVisitesTechniques()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          console.log(' Données reçues de l\'API:', data);
          
          // Vérifier que data est bien un tableau
          if (Array.isArray(data)) {
            this.visites = data;
          } else {
            console.error(' Les données reçues ne sont pas un tableau:', data);
            this.visites = [];
            this.errorMessage = 'Format de données invalide';
          }
          
          this.isLoading = false;
          console.log(' Visites techniques chargées:', this.visites.length, 'visites');
        },
        error: (error) => {
          console.error(' Erreur lors du chargement:', error);
          this.errorMessage = 'Impossible de charger les visites techniques.';
          this.visites = []; // S'assurer que c'est un tableau vide
          this.isLoading = false;
        }
      });
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================
  /**
   * Filtre les visites en fonction du terme de recherche et du véhicule sélectionné
   * Recherche dans: observation, immatriculation véhicule, nom conducteur, date
   * @returns Liste filtrée et triée des visites
   */
  get filteredVisites(): VisiteTechnique[] {
    let filtered = [...this.visites];
    
    // Filtre par véhicule sélectionné
    const vehiculeFilterId = Number(this.selectedVehiculeFilter);
    if (vehiculeFilterId > 0) {
      filtered = filtered.filter(v => v.vehicule === vehiculeFilterId);
    }
    
    // Filtre par statut
    if (this.selectedStatutFilter !== 'all') {
      filtered = filtered.filter(v => this.getStatutVisite(v) === this.selectedStatutFilter);
    }
    
    // Filtre par terme de recherche
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(v =>
        // Recherche uniquement dans les champs pertinents (pas dans observation)
        (this.getConducteurLabel(v.conducteur).toLowerCase().includes(term) || false) ||
        (v.date_visite?.includes(term) || false)
      );
    }
    
    return this.sortData(filtered);
  }

  sortData(data: VisiteTechnique[]): VisiteTechnique[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'date_visite':
          comparison = new Date(a.date_visite).getTime() - new Date(b.date_visite).getTime();
          break;
        case 'vehicule':
          comparison = this.getVehiculeLabel(a.vehicule).localeCompare(this.getVehiculeLabel(b.vehicule));
          break;
        case 'statut':
          comparison = this.getStatutVisite(a).localeCompare(this.getStatutVisite(b));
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
   *  Ouvre la modale de création d'une nouvelle visite
   */
  openCreateModal() {
    this.isEditMode = false;
    this.selectedVisite = null;
    this.resetForm();
    this.errors = {};
    this.showModal = true;
  }

  /**
   *  Ouvre la modale d'édition d'une visite existante
   * @param visite La visite à éditer
   */
  openEditModal(visite: VisiteTechnique) {
    this.isEditMode = true;
    this.selectedVisite = visite;
    this.formData = {
      vehicule: visite.vehicule,
      conducteur: visite.conducteur,
      date_visite: visite.date_visite,
      observation: visite.observation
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
   *  Ouvre la modale de confirmation avant suppression
   * @param visite La visite à supprimer
   */
  openDeleteModal(visite: VisiteTechnique) {
    this.selectedVisite = visite;
    this.showDeleteModal = true;
  }

  /**
   *  Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedVisite = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================
  /**
   *  Valide tous les champs du formulaire
   * Vérifie: vehicule, conducteur, date_visite, observation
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
    
    // Validation de la date de visite
    if (!this.formData.date_visite?.trim()) {
      this.errors['date_visite'] = 'La date de visite est requise';
    } else if (!this.isEditMode && this.formData.vehicule) {
      // Vérifier qu'il n'existe pas déjà une visite pour ce véhicule cette année
      const vehiculeId = Number(this.formData.vehicule);
      if (this.hasVisiteThisYear(vehiculeId, this.formData.date_visite)) {
        const annee = new Date(this.formData.date_visite).getFullYear();
        this.errors['date_visite'] = `Une visite technique existe déjà pour ce véhicule en ${annee}. Les visites se font une fois par an.`;
      }
    }
    
    // Validation de l'observation (optionnelle mais recommandée)
    if (!this.formData.observation?.trim()) {
      this.errors['observation'] = 'Une observation est recommandée';
    }
    
    return Object.keys(this.errors).length === 0;
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================
  /**
   *  Sauvegarde une visite technique (création ou édition)
   * - En CRÉATION: envoie POST à l'API Django
   * - En ÉDITION: envoie PUT à l'API Django
   */
  saveVisite() {
    // Validation obligatoire
    if (!this.validateForm()) {
      console.log(' Validation échouée, erreurs:', this.errors);
      return;
    }

    console.log('=== DEBUT SAVE VISITE TECHNIQUE ===');
    console.log('isEditMode:', this.isEditMode);
    console.log('Données formulaire:', this.formData);
    console.log('Fichier sélectionné:', this.selectedFile);

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Préparer le payload avec le fichier si présent
    const payload: VisiteTechniquePayload = {
      ...this.formData as VisiteTechniquePayload
    };
    
    // Ajouter le fichier au payload s'il existe
    if (this.selectedFile) {
      payload.document = this.selectedFile;
    }

    if (this.isEditMode && this.selectedVisite?.id) {
      //  MODE ÉDITION - PUT request
      
      console.log(' Payload modification envoyé au backend:', payload);
      
      this.visiteService.updateVisiteTechnique(this.selectedVisite.id, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedVisite) => {
            // Mettre à jour la liste locale
            const index = this.visites.findIndex(v => v.id === updatedVisite.id);
            if (index !== -1) {
              this.visites[index] = updatedVisite;
            }
            this.successMessage = ' Visite technique modifiée avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Visite mise à jour:', updatedVisite);
          },
          error: (error) => {
            console.error(' Erreur lors de la modification:', error);
            if (error.error && typeof error.error === 'object') {
              console.error('Details erreur:', error.error);
              const errorMessages = Object.entries(error.error)
                .map(([key, value]: [string, any]) => key + ': ' + value)
                .join(', ');
              this.errorMessage = 'Erreur: ' + errorMessages;
            } else {
              this.errorMessage = 'Erreur lors de la modification de la visite';
            }
            this.isLoading = false;
          }
        });
    } else {
      //  MODE CRÉATION - POST request
      console.log(' Payload envoyé au backend:', payload);
      
      this.visiteService.createVisiteTechnique(payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (newVisite) => {
            // Ajouter à la liste locale
            this.visites.push(newVisite);
            this.successMessage = ' Visite technique créée avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Visite créée:', newVisite);
          },
          error: (error) => {
            console.error(' Erreur lors de la création:', error);
            if (error.error && typeof error.error === 'object') {
              console.error('Details erreur:', error.error);
              const errorMessages = Object.entries(error.error)
                .map(([key, value]: [string, any]) => key + ': ' + value)
                .join(', ');
              this.errorMessage = 'Erreur: ' + errorMessages;
            } else {
              this.errorMessage = 'Erreur lors de la création de la visite';
            }
            this.isLoading = false;
          }
        });
    }
  }

  /**
   *  Supprime une visite technique de la liste
   * Confirmation requise via modale
   */
  deleteVisite() {
    if (this.selectedVisite?.id) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.visiteService.deleteVisiteTechnique(this.selectedVisite.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            // Retirer de la liste locale
            this.visites = this.visites.filter(v => v.id !== this.selectedVisite?.id);
            this.successMessage = ' Visite technique supprimée avec succès!';
            this.isLoading = false;
            this.closeDeleteModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Visite supprimée');
          },
          error: (error) => {
            console.error(' Erreur lors de la suppression:', error);
            this.errorMessage = 'Erreur lors de la suppression de la visite';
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
   *  Compte le nombre de visites pour un véhicule donné
   * @param vehiculeId ID du véhicule
   * @returns Nombre de visites
   */
  getVisiteCountForVehicule(vehiculeId: number): number {
    return this.visites.filter(v => v.vehicule === vehiculeId).length;
  }
  /**
   * 🔍 Obtient la dernière visite technique pour un véhicule donné
   * @param vehiculeId ID du véhicule
   * @returns La dernière visite ou null
   */
  getDerniereVisite(vehiculeId: number): VisiteTechnique | null {
    const visitesVehicule = this.visites
      .filter(v => v.vehicule === vehiculeId)
      .sort((a, b) => new Date(b.date_visite).getTime() - new Date(a.date_visite).getTime());
    
    return visitesVehicule.length > 0 ? visitesVehicule[0] : null;
  }

  /**
   * Calcule la date de la prochaine visite technique (date + 1 an)
   * @param visite La visite technique actuelle
   * @returns Date de la prochaine visite au format YYYY-MM-DD
   */
  getDateProchaineVisite(visite: VisiteTechnique): string {
    const dateVisite = new Date(visite.date_visite);
    dateVisite.setFullYear(dateVisite.getFullYear() + 1);
    return dateVisite.toISOString().split('T')[0];
  }

  /**
   * Vérifie si une visite existe déjà pour ce véhicule dans l'année donnée
   * @param vehiculeId ID du véhicule
   * @param dateVisite Date de la visite à vérifier
   * @returns true si une visite existe déjà cette année
   */
  hasVisiteThisYear(vehiculeId: number, dateVisite: string): boolean {
    const annee = new Date(dateVisite).getFullYear();
    return this.visites.some(v => {
      if (v.vehicule !== vehiculeId) return false;
      // En mode édition, ignorer la visite en cours de modification
      if (this.isEditMode && this.selectedVisite?.id === v.id) return false;
      const anneeVisite = new Date(v.date_visite).getFullYear();
      return anneeVisite === annee;
    });
  }
  /**
   *  Calcule le statut d'une visite technique
   * @param visite La visite technique
   * @returns 'valide' | 'a_renouveler' | 'expiree'
   */
  getStatutVisite(visite: VisiteTechnique): 'valide' | 'a_renouveler' | 'expiree' {
    const prochaineDate = new Date(this.getDateProchaineVisite(visite));
    const aujourdhui = new Date();
    const joursRestants = Math.floor((prochaineDate.getTime() - aujourdhui.getTime()) / (1000 * 60 * 60 * 24));
    
    if (joursRestants < 0) return 'expiree';
    if (joursRestants <= 30) return 'a_renouveler';
    return 'valide';
  }

  /**
   *  Obtient la classe CSS du badge selon le statut
   * @param statut Le statut de la visite
   * @returns Classes CSS pour le badge
   */
  getStatutBadgeClass(statut: string): string {
    switch(statut) {
      case 'valide':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'a_renouveler':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'expiree':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  }

  /**
   * Obtient le label du statut
   * @param statut Le statut de la visite
   * @returns Label du statut en français
   */
  getStatutLabel(statut: string): string {
    switch(statut) {
      case 'valide': return ' Valide';
      case 'a_renouveler': return ' À Renouveler';
      case 'expiree': return ' Expirée';
      default: return statut;
    }
  }  /**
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
      date_visite: '',
      observation: ''
    };
    
    // Libérer l'URL temporaire si elle existe
    if (this.selectedFileUrl) {
      URL.revokeObjectURL(this.selectedFileUrl);
      this.selectedFileUrl = null;
    }
    
    this.selectedFile = null;
    this.errors = {};
  }

  /**
   *  Gestionnaire de changement pour le filtre de véhicule
   * Convertit la valeur string en number
   */
  onVehiculeFilterChange(value: any) {
    this.selectedVehiculeFilter = Number(value);
    console.log(' Filtre véhicule changé:', this.selectedVehiculeFilter, 'Type:', typeof this.selectedVehiculeFilter);
    console.log(' Visites filtrées:', this.filteredVisites.length);
  }
  /**
   *  Gestionnaire de sélection de fichier PDF
   * @param event Événement de changement du input file
   */
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      
      // Vérifier que c'est un PDF
      if (file.type === 'application/pdf') {
        // Libérer l'ancienne URL temporaire si elle existe
        if (this.selectedFileUrl) {
          URL.revokeObjectURL(this.selectedFileUrl);
        }
        
        this.selectedFile = file;
        // Créer une URL temporaire pour prévisualiser le fichier
        this.selectedFileUrl = URL.createObjectURL(file);
        console.log(' Fichier sélectionné:', file.name, '-', (file.size / 1024).toFixed(2), 'KB');
      } else {
        this.errors['document'] = 'Seuls les fichiers PDF sont acceptés';
        input.value = ''; // Réinitialiser l'input
        this.selectedFile = null;
        this.selectedFileUrl = null;
      }
    }
  }

  /**
   * 📄 Obtenir l'URL du document pour visualisation
   * - Si un fichier est sélectionné : retourne l'URL temporaire
   * - Sinon : retourne l'URL du backend (complète avec http://localhost:8000)
   */
  getDocumentUrl(visite: VisiteTechnique): string | null {
    if (!visite.document) return null;
    
    console.log('🔍 Document brut du backend:', visite.document);
    
    // Si l'URL commence par http://localhost:8000/ mais sans /media/, /static/ ou /api/
    if (visite.document.startsWith('http://localhost:8000/') && 
        !visite.document.includes('/media/') && 
        !visite.document.includes('/static/') && 
        !visite.document.includes('/api/')) {
      // Extraire le nom du fichier et construire l'URL correcte
      const fileName = visite.document.replace('http://localhost:8000/', '');
      const fullUrl = `http://localhost:8000/media/${fileName}`;
      console.log('✅ URL corrigée avec /media/:', fullUrl);
      return fullUrl;
    }
    
    // Si l'URL commence déjà par http, la retourner telle quelle
    if (visite.document.startsWith('http')) {
      console.log('✅ URL complète détectée:', visite.document);
      return visite.document;
    }
    
    // Si l'URL commence par /, ajouter juste le préfixe du backend
    if (visite.document.startsWith('/')) {
      const fullUrl = `http://localhost:8000${visite.document}`;
      console.log('✅ Chemin absolu - URL construite:', fullUrl);
      return fullUrl;
    }
    
    // Sinon, c'est juste un nom de fichier - construire l'URL complète avec /media/
    const fullUrl = `http://localhost:8000/media/${visite.document}`;
    console.log('✅ Nom de fichier seul - URL construite:', fullUrl);
    return fullUrl;
  }

  /**
   * 📄 Obtenir l'URL du fichier sélectionné pour prévisualisation
   */
  getSelectedFileUrl(): string | null {
    return this.selectedFileUrl;
  }}
