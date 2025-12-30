import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Panne, PannePayload, PanneService } from '../../shared/services/panne.service';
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
  selector: 'app-pannes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    PageBreadcrumbComponent,
    ComponentCardComponent,
    //BadgeComponent,
    ModalComponent,
    //FormFieldComponent
  ],
  templateUrl: './pannes.component.html',
  styles: ``
})
export class PannesComponent implements OnInit, OnDestroy {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  /** Liste complète des pannes chargées de l'API */
  pannes: Panne[] = [];
  
  /** Liste des véhicules disponibles */
  vehicules: Vehicule[] = [];
  
  /** Liste des conducteurs disponibles */
  conducteurs: Conducteur[] = [];
  
  /** Indicateur de chargement (pour afficher un spinner) */
  isLoading: boolean = false;
  
  /** Message d'erreur global */
  errorMessage: string = '';

  /** Message de succès */
  successMessage: string = '';

  /** Colonne de tri actuelle */
  sortColumn: string = 'date_panne';
  
  /** Direction du tri (asc = ascendant, desc = descendant) */
  sortDirection: 'asc' | 'desc' = 'desc';
  
  /** Terme de recherche entré par l'utilisateur */
  searchTerm: string = '';
  
  /** 
   * Objet pour tracker l'affichage des dates de réparation
   * Clé = ID de la panne, Valeur = true si date visible, false sinon
   * Exemple: { 5: true, 12: false } => date visible pour panne ID 5
   */
  datesReparationVisibles: { [panneId: number]: boolean } = {};
  
  /** Filtre par véhicule sélectionné (0 = tous les véhicules) */
  selectedVehiculeFilter: number = 0;
  
  /** Filtre par statut de panne ('all' = toutes) */
  selectedStatutFilter: string = 'all';
  
  /** Filtre par gravité ('all' = toutes) */
  selectedGraviteFilter: string = 'all';
  
  /** Filtre par type de panne ('all' = toutes) */
  selectedTypePanneFilter: string = 'all';
  
  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  /** Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /** Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /** Flag pour savoir si on est en mode édition ou création */
  isEditMode: boolean = false;
  
  /** La panne actuellement sélectionnée (pour édition/suppression) */
  selectedPanne: Panne | null = null;
  
  // ============================================================
  //  DONNÉES DU FORMULAIRE
  // ============================================================
  /** Objet formulaire - contient les données saisies par l'utilisateur */
  formData: Partial<PannePayload> = {
    vehicule: 0,
    conducteur: 0,
    type_panne: 'MOTEUR',
    gravite: 'MOYENNE',
    description: '',
    date_panne: '',
    lieu_panne: '',
    statut: 'SIGNALEE',
    garage: ''
  };
  
  // ============================================================
  //  GESTION DES ERREURS ET FICHIERS
  // ============================================================
  /** Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};
  
  /** Fichier PDF de facture sélectionné pour l'upload */
  selectedFile: File | null = null;
  
  /** URL temporaire pour prévisualiser le fichier sélectionné */
  selectedFileUrl: string | null = null;
  
  // ============================================================
  //  OPTIONS DE SÉLECTION
  // ============================================================
  /** Types de panne disponibles */
  typesPanne = [
    { value: 'MOTEUR', label: 'Panne moteur' },
    { value: 'FREINAGE', label: 'Problème de freinage' },
    { value: 'ELECTRIQUE', label: 'Panne électrique' },
    { value: 'PNEUMATIQUE', label: 'Pneu crevé/usé' },
    { value: 'CLIMATISATION', label: 'Climatisation' },
    { value: 'DIRECTION', label: 'Problème de direction' },
    { value: 'TRANSMISSION', label: 'Transmission' },
    { value: 'SUSPENSION', label: 'Suspension' },
    { value: 'ECLAIRAGE', label: 'Éclairage défectueux' },
    { value: 'CARROSSERIE', label: 'Carrosserie' },
    { value: 'AUTRE', label: 'Autre' }
  ];
  
  /** Niveaux de gravité disponibles */
  niveauxGravite = [
    { value: 'MINEURE', label: 'Mineure' },
    { value: 'MOYENNE', label: 'Moyenne' },
    { value: 'GRAVE', label: 'Grave' },
    { value: 'CRITIQUE', label: 'Critique' }
  ];
  
  /** Statuts de panne disponibles */
  statutsPanne = [
    { value: 'SIGNALEE', label: 'Signalée' },
    { value: 'EN_COURS', label: 'En cours de réparation' },
    { value: 'REPAREE', label: 'Réparée' },
    { value: 'EN_ATTENTE_PIECE', label: 'En attente de pièce' },
    { value: 'NON_REPARABLE', label: 'Non réparable' }
  ];
  
  // ============================================================
  //  UNSUBSCRIBE MANAGEMENT
  // ============================================================
  /** Subject pour gérer les unsubscribe de manière centralisée */
  private destroy$ = new Subject<void>();

  constructor(
    private panneService: PanneService,
    private vehiculeService: VehiculeService,
    private conducteurService: ConducteurService
  ) {}

  ngOnInit() {
    // Au chargement du composant, charger la liste des pannes et les données de référence
    this.loadPannes();
    this.loadVehiculesEtConducteurs();
  }

  ngOnDestroy() {
    // Nettoyer l'URL temporaire si elle existe
    if (this.selectedFileUrl) {
      URL.revokeObjectURL(this.selectedFileUrl);
    }
    // Nettoyer tous les subscriptions
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================
  /**
   * Charge les véhicules et conducteurs en parallèle
   * Utilise forkJoin pour charger les deux listes simultanément
   */
  loadVehiculesEtConducteurs() {
    forkJoin({
      vehicules: this.vehiculeService.getAll(),
      conducteurs: this.conducteurService.getAll()  // Retour à getAll() normal
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.vehicules = data.vehicules;
          this.conducteurs = data.conducteurs;
          console.log('🚗 Véhicules chargés:', this.vehicules.length);
          console.log('👥 Conducteurs chargés:', this.conducteurs.length);
          console.log('👥 IDs conducteurs:', this.conducteurs.map(c => c.id));
        },
        error: (error) => {
          console.error('❌ Erreur lors du chargement des données de référence:', error);
          console.error('Détails erreur:', error.error);
          this.errorMessage = 'Impossible de charger les véhicules et conducteurs.';
        }
      });
  }

  /**
   * Charge toutes les pannes depuis l'API Django
   * Utilise des Observables avec RxJS
   */
  loadPannes() {
    this.isLoading = true;
    this.errorMessage = '';

    this.panneService.getPannes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data: any) => {
          console.log('📦 Données reçues de l\'API:', data);
          
          // Vérifier que data.results est bien un tableau (réponse paginée)
          if (data && data.results && Array.isArray(data.results)) {
            this.pannes = data.results;
            console.log(' Première panne (exemple):', this.pannes[0]);
            if (this.pannes[0]) {
              console.log(' - vehicule:', this.pannes[0].vehicule, 'type:', typeof this.pannes[0].vehicule);
              console.log(' - conducteur:', this.pannes[0].conducteur, 'type:', typeof this.pannes[0].conducteur);
            }
          } else {
            console.error('❌ Les données reçues ne sont pas au format attendu:', data);
            this.pannes = [];
            this.errorMessage = 'Format de données invalide';
          }
          
          this.isLoading = false;
          console.log(' Pannes chargées:', this.pannes.length, 'pannes');
          
          // DEBUG : Afficher les factures pour vérifier si elles sont retournées
          console.log('🔍 DEBUG FACTURES:');
          this.pannes.forEach((p, index) => {
            if (p.facture) {
              console.log(`  Panne #${p.id} - Facture: ${p.facture}`);
            }
          });
        },
        error: (error: any) => {
          console.error(' Erreur lors du chargement:', error);
          this.errorMessage = 'Impossible de charger les pannes.';
          this.pannes = []; // S'assurer que c'est un tableau vide
          this.isLoading = false;
        }
      });
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================
  /**
   * Filtre les pannes en fonction des critères sélectionnés
   * Recherche dans: description, lieu, conducteur, immatriculation véhicule
   * @returns Liste filtrée et triée des pannes
   */
  get filteredPannes(): Panne[] {
    let filtered = [...this.pannes];
    
    // Filtre par véhicule sélectionné
    const vehiculeFilterId = Number(this.selectedVehiculeFilter);
    if (vehiculeFilterId > 0) {
      filtered = filtered.filter(p => p.vehicule === vehiculeFilterId);
    }
    
    // Filtre par statut
    if (this.selectedStatutFilter !== 'all') {
      filtered = filtered.filter(p => p.statut === this.selectedStatutFilter);
    }
    
    // Filtre par gravité
    if (this.selectedGraviteFilter !== 'all') {
      filtered = filtered.filter(p => p.gravite === this.selectedGraviteFilter);
    }
    
    // Filtre par type de panne
    if (this.selectedTypePanneFilter !== 'all') {
      filtered = filtered.filter(p => p.type_panne === this.selectedTypePanneFilter);
    }
    
    // Filtre par terme de recherche
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(p =>
        (p.description?.toLowerCase().includes(term) || false) ||
        (p.lieu_panne?.toLowerCase().includes(term) || false) ||
        (this.getConducteurLabel(p).toLowerCase().includes(term) || false) ||
        (this.getVehiculeLabel(p.vehicule).toLowerCase().includes(term) || false)
      );
    }
    
    return this.sortPannesData(filtered);
  }

  sortPannesData(data: Panne[]): Panne[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'date_panne':
          comparison = new Date(a.date_panne).getTime() - new Date(b.date_panne).getTime();
          break;
        case 'vehicule':
          comparison = this.getVehiculeLabel(a.vehicule).localeCompare(this.getVehiculeLabel(b.vehicule));
          break;
        case 'gravite':
          const graviteOrder: { [key: string]: number } = { 'critique': 3, 'majeure': 2, 'mineure': 1 };
          comparison = (graviteOrder[a.gravite] || 0) - (graviteOrder[b.gravite] || 0);
          break;
        case 'statut':
          comparison = (a.statut || '').localeCompare(b.statut || '');
          break;
        default:
          comparison = new Date(b.date_panne).getTime() - new Date(a.date_panne).getTime();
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

  /** Ancien tri - conservé comme fallback */
  sortOld(filtered: Panne[]): Panne[] {
    // Tri par date décroissante (plus récent en premier), puis par gravité
    return filtered.sort((a, b) => {
      // D'abord par date de panne décroissante
      const dateCompare = new Date(b.date_panne).getTime() - new Date(a.date_panne).getTime();
      if (dateCompare !== 0) return dateCompare;
      
      // Puis par gravité (CRITIQUE > GRAVE > MOYENNE > MINEURE)
      const graviteOrder: { [key: string]: number } = {
        'CRITIQUE': 4,
        'GRAVE': 3,
        'MOYENNE': 2,
        'MINEURE': 1
      };
      return (graviteOrder[b.gravite] || 0) - (graviteOrder[a.gravite] || 0);
    });
  }

  // ============================================================
  //  GESTION DES MODALES
  // ============================================================
  /**
   * Ouvre la modale de création d'une nouvelle panne
   */
  openCreateModal() {
    this.isEditMode = false;
    this.selectedPanne = null;
    this.resetForm();
    this.errors = {};
    this.showModal = true;
  }

  /**
   * Ouvre la modale d'édition d'une panne existante
   * @param panne La panne à éditer
   */
  openEditModal(panne: Panne) {
    // Si la panne n'a pas l'ID du conducteur (cas de PanneList), charger le détail complet
    if (!panne.conducteur && panne.id) {
      this.isLoading = true;
      this.panneService.getPanneById(panne.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (panneDetail: Panne) => {
            this.isLoading = false;
            this.openEditModalWithData(panneDetail);
          },
          error: (error: any) => {
            console.error('❌ Erreur lors du chargement du détail de la panne:', error);
            this.errorMessage = 'Impossible de charger les détails de la panne';
            this.isLoading = false;
          }
        });
    } else {
      this.openEditModalWithData(panne);
    }
  }

  /**
   * Ouvre la modale d'édition avec les données complètes
   * @param panne La panne avec toutes les données
   */
  private openEditModalWithData(panne: Panne) {
    this.isEditMode = true;
    this.selectedPanne = panne;
    
    // Extraire l'ID du véhicule (peut être un objet ou un number)
    let vehiculeId: any = null;
    if (panne.vehicule_id) {
      vehiculeId = panne.vehicule_id;
    } else if (typeof panne.vehicule === 'number') {
      vehiculeId = panne.vehicule;
    } else if (panne.vehicule && typeof panne.vehicule === 'object' && panne.vehicule.id) {
      vehiculeId = panne.vehicule.id;
    }
    
    // Extraire l'ID du conducteur (peut être un objet ou un number)
    let conducteurId: any = null;
    if (panne.conducteur_id) {
      conducteurId = panne.conducteur_id;
    } else if (typeof panne.conducteur === 'number') {
      conducteurId = panne.conducteur;
    } else if (panne.conducteur && typeof panne.conducteur === 'object' && panne.conducteur.id) {
      conducteurId = panne.conducteur.id;
    }
    
    console.log('🔧 Édition panne - vehiculeId:', vehiculeId, 'conducteurId:', conducteurId);
    
    this.formData = {
      vehicule: vehiculeId,
      conducteur: conducteurId,
      type_panne: panne.type_panne,
      gravite: panne.gravite,
      description: panne.description,
      date_panne: this.convertToDateInputFormat(panne.date_panne),
      lieu_panne: panne.lieu_panne,
      statut: panne.statut,
      garage: panne.garage || ''
    };
    
    console.log('📋 formData après assignation:', this.formData);
    console.log('📅 Types - vehicule:', typeof this.formData.vehicule, 'conducteur:', typeof this.formData.conducteur);
    console.log('👥 Conducteurs disponibles:', this.conducteurs.map(c => ({ id: c.id, nom: `${c.prenom} ${c.nom}`, type: typeof c.id })));
    console.log('🚗 Véhicules disponibles:', this.vehicules.map(v => ({ id: v.id, immat: v.immatriculation, type: typeof v.id })));
    
    // Vérifier si le conducteur et le véhicule existent dans les listes
    const conducteurExists = this.conducteurs.some(c => c.id === conducteurId);
    const vehiculeExists = this.vehicules.some(v => v.id === vehiculeId);
    
    if (!conducteurExists) {
      console.warn('⚠️ ATTENTION: Le conducteur ID', conducteurId, 'n\'existe pas dans la liste chargée !');
      this.errorMessage = `Le conducteur associé à cette panne (ID: ${conducteurId}) n'est plus disponible ou a été supprimé.`;
    }
    
    if (!vehiculeExists) {
      console.warn('⚠️ ATTENTION: Le véhicule ID', vehiculeId, 'n\'existe pas dans la liste chargée !');
      this.errorMessage = `Le véhicule associé à cette panne (ID: ${vehiculeId}) n'est plus disponible ou a été supprimé.`;
    }
    
    this.errors = {};
    this.showModal = true;
  }

  /**
   * Ferme la modale de création/édition et réinitialise le formulaire
   */
  closeModal() {
    this.showModal = false;
    this.resetForm();
    this.errors = {};
  }

  /**
   * Ouvre la modale de confirmation avant suppression
   * @param panne La panne à supprimer
   */
  openDeleteModal(panne: Panne) {
    this.selectedPanne = panne;
    this.showDeleteModal = true;
  }

  /**
   * Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedPanne = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================
  /**
   * Valide tous les champs du formulaire
   * Vérifie: vehicule, conducteur, type_panne, gravite, description, date_panne, lieu_panne
   * @returns true si valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};
    
    // Validation du véhicule
    if (!this.formData.vehicule || typeof this.formData.vehicule !== 'number' || this.formData.vehicule <= 0) {
      this.errors['vehicule'] = 'Le véhicule est requis';
    }
    
    // Validation du conducteur
    if (!this.formData.conducteur || typeof this.formData.conducteur !== 'number' || this.formData.conducteur <= 0) {
      this.errors['conducteur'] = 'Le conducteur est requis';
    }
    
    // Validation du type de panne
    if (!this.formData.type_panne?.trim()) {
      this.errors['type_panne'] = 'Le type de panne est requis';
    }
    
    // Validation de la gravité
    if (!this.formData.gravite?.trim()) {
      this.errors['gravite'] = 'La gravité est requise';
    }
    
    // Validation de la description
    if (!this.formData.description?.trim()) {
      this.errors['description'] = 'La description est requise';
    } else if (this.formData.description.trim().length < 10) {
      this.errors['description'] = 'La description doit contenir au moins 10 caractères';
    }
    
    // Validation de la date de panne
    if (!this.formData.date_panne?.trim()) {
      this.errors['date_panne'] = 'La date de panne est requise';
    } else {
      // Vérifier que la date n'est pas dans le futur
      const datePanne = new Date(this.formData.date_panne);
      const aujourdhui = new Date();
      aujourdhui.setHours(23, 59, 59, 999); // Fin de journée
      
      if (datePanne > aujourdhui) {
        this.errors['date_panne'] = 'La date de panne ne peut pas être dans le futur';
      }
    }
    
    // Validation du lieu de panne
    if (!this.formData.lieu_panne?.trim()) {
      this.errors['lieu_panne'] = 'Le lieu de panne est requis';
    }
    
    // Validation du statut
    if (!this.formData.statut?.trim()) {
      this.errors['statut'] = 'Le statut est requis';
    }
    
    // Validation du garage (optionnel mais recommandé si statut EN_COURS ou REPAREE)
    if ((this.formData.statut === 'EN_COURS' || this.formData.statut === 'REPAREE') && !this.formData.garage?.trim()) {
      this.errors['garage'] = 'Le garage est recommandé pour une panne en réparation ou réparée';
    }
    
    return Object.keys(this.errors).length === 0;
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================
  /**
   * Sauvegarde une panne (création ou édition)
   * - En CRÉATION: envoie POST à l'API Django
   * - En ÉDITION: envoie PUT à l'API Django
   */
  savePanne() {
    console.log(' DEBUT savePanne()');
    console.log(' selectedFile:', this.selectedFile);
    console.log(' formData avant validation:', this.formData);
    
    // Validation obligatoire
    if (!this.validateForm()) {
      console.log(' Validation échouée, erreurs:', this.errors);
      return;
    }

    console.log('=== DEBUT SAVE PANNE ===');
    console.log('isEditMode:', this.isEditMode);
    console.log('Données formulaire:', this.formData);
    console.log('Fichier sélectionné:', this.selectedFile);

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Préparer le payload avec le fichier si présent
    const payload: PannePayload = {
      ...this.formData as PannePayload
    };
    
    // Ajouter le fichier de facture au payload s'il existe
    if (this.selectedFile) {
      console.log(' Ajout du fichier facture au payload:', this.selectedFile.name);
      payload.facture = this.selectedFile;
    } else {
      console.log(' Aucun fichier facture sélectionné');
    }
    
    console.log(' Payload final:', payload);

    if (this.isEditMode && this.selectedPanne?.id) {
      // MODE ÉDITION - PUT request
      
      console.log(' Payload modification envoyé au backend:', payload);
      
      this.panneService.update(this.selectedPanne.id, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedPanne: any) => {
            console.log(' Panne mise à jour:', updatedPanne);
            // Recharger toutes les pannes pour avoir les données à jour
            this.loadPannes();
            this.successMessage = ' Panne modifiée avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
          },
          error: (error: any) => {
            console.error(' Erreur lors de la modification:', error);
            if (error.error && typeof error.error === 'object') {
              console.error('Details erreur:', error.error);
              const errorMessages = Object.entries(error.error)
                .map(([key, value]: [string, any]) => key + ': ' + value)
                .join(', ');
              this.errorMessage = 'Erreur: ' + errorMessages;
            } else {
              this.errorMessage = 'Erreur lors de la modification de la panne';
            }
            this.isLoading = false;
          }
        });
    } else {
      // MODE CRÉATION - POST request
      console.log('Payload envoyé au backend:', payload);
      
         this.panneService.createPanne(payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (newPanne: Panne) => {
            console.log(' Panne créée:', newPanne);
            // Recharger toutes les pannes pour avoir les données à jour
            this.loadPannes();
            this.successMessage = ' Panne créée avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
          },
          error: (error: any) => {
            console.error(' Erreur lors de la création:', error);
            if (error.error && typeof error.error === 'object') {
              console.error('Details erreur:', error.error);
              const errorMessages = Object.entries(error.error)
                .map(([key, value]: [string, any]) => key + ': ' + value)
                .join(', ');
              this.errorMessage = 'Erreur: ' + errorMessages;
            } else {
              this.errorMessage = 'Erreur lors de la création de la panne';
            }
            this.isLoading = false;
          }
        });
    }
  }

  /**
   * Supprime une panne de la liste
   * Confirmation requise via modale
   */
  deletePanne() {
    if (this.selectedPanne?.id) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.panneService.deletePanne(this.selectedPanne.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            // Retirer de la liste locale
            this.pannes = this.pannes.filter(p => p.id !== this.selectedPanne?.id);
            this.successMessage = ' Panne supprimée avec succès!';
            this.isLoading = false;
            this.closeDeleteModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Panne supprimée');
          },
          error: (error: any) => {
            console.error(' Erreur lors de la suppression:', error);
            this.errorMessage = 'Erreur lors de la suppression de la panne';
            this.isLoading = false;
          }
        });
    }
  }

  // ============================================================
  //  UTILITAIRES - LABELS ET AFFICHAGE
  // ============================================================
  /**
   * Obtenir le label d'affichage d'un véhicule
   * Format: "IMMATRICULATION - MARQUE DESIGNATION"
   * @param vehiculeId ID du véhicule
   * @returns Label formaté du véhicule
   */
  getVehiculeLabel(vehicule: number | any): string {
    // Si vehicule est un objet (PanneDetail)
    if (vehicule && typeof vehicule === 'object') {
      if (vehicule.immatriculation && vehicule.modele_info) {
        return `${vehicule.immatriculation} - ${vehicule.modele_info}`;
      }
      if (vehicule.immatriculation) {
        return vehicule.immatriculation;
      }
    }
    // Si vehicule est un ID number
    if (typeof vehicule === 'number') {
      const v = this.vehicules.find(veh => veh.id === vehicule);
      if (v) {
        return `${v.immatriculation} - ${v.modele_info || 'Véhicule'}`;
      }
      return 'Véhicule #' + vehicule;
    }
    return 'Véhicule inconnu';
  }

  /**
   * Obtenir le label d'affichage d'un conducteur
   * Format: "PRENOM NOM"
   * @param conducteurId ID du conducteur
   * @returns Label formaté du conducteur
   */
  getConducteurLabel(panne: Panne): string {
    // Si conducteur_nom est fourni par le backend (PanneList), l'utiliser directement
    if (panne.conducteur_nom) {
      return panne.conducteur_nom;
    }
    // Si conducteur est un objet (PanneDetail)
    if (panne.conducteur && typeof panne.conducteur === 'object') {
      const c = panne.conducteur as any;
      if (c.prenom && c.nom) {
        return `${c.prenom} ${c.nom}`;
      }
      if (c.nom_complet) {
        return c.nom_complet;
      }
    }
    // Si conducteur est un ID, chercher dans la liste
    if (typeof panne.conducteur === 'number') {
      const conducteur = this.conducteurs.find(c => c.id === panne.conducteur);
      if (conducteur) {
        return `${conducteur.prenom} ${conducteur.nom}`;
      }
      return 'Conducteur #' + panne.conducteur;
    }
    // Essayer avec conducteur_id
    if (panne.conducteur_id) {
      const conducteur = this.conducteurs.find(c => c.id === panne.conducteur_id);
      if (conducteur) {
        return `${conducteur.prenom} ${conducteur.nom}`;
      }
      return 'Conducteur #' + panne.conducteur_id;
    }
    return 'Conducteur inconnu';
  }

  /**
   * Obtenir le label d'un type de panne
   * @param typePanne Code du type de panne
   * @returns Label en français
   */
  getTypePanneLabel(typePanne: string): string {
    const type = this.typesPanne.find(t => t.value === typePanne);
    return type ? type.label : typePanne;
  }

  /**
   * Obtenir le label d'une gravité
   * @param gravite Code de gravité
   * @returns Label en français
   */
  getGraviteLabel(gravite: string): string {
    const grav = this.niveauxGravite.find(g => g.value === gravite);
    return grav ? grav.label : gravite;
  }

  /**
   * Obtenir le label d'un statut
   * @param statut Code du statut
   * @returns Label en français
   */
  getStatutLabel(statut: string): string {
    const stat = this.statutsPanne.find(s => s.value === statut);
    return stat ? stat.label : statut;
  }

  // ============================================================
  //  UTILITAIRES - CLASSES CSS POUR BADGES
  // ============================================================
  /**
   * Obtient la classe CSS du badge selon le statut
   * @param statut Le statut de la panne
   * @returns Classes CSS pour le badge
   */
  getStatutBadgeClass(statut: string): string {
    switch(statut) {
      case 'SIGNALEE':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'EN_COURS':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'REPAREE':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'EN_ATTENTE_PIECE':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'NON_REPARABLE':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  }

  /**
   * Obtient la classe CSS du badge selon la gravité
   * @param gravite La gravité de la panne
   * @returns Classes CSS pour le badge
   */
  getGraviteBadgeClass(gravite: string): string {
    switch(gravite) {
      case 'MINEURE':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'MOYENNE':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'GRAVE':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'CRITIQUE':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  }

  /**
   * Obtient la classe CSS du badge selon le type de panne
   * @param typePanne Le type de panne
   * @returns Classes CSS pour le badge
   */
  getTypePanneBadgeClass(typePanne: string): string {
    switch(typePanne) {
      case 'MOTEUR':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'FREINAGE':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'ELECTRIQUE':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'PNEUMATIQUE':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      case 'CLIMATISATION':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200';
      case 'DIRECTION':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
      case 'TRANSMISSION':
        return 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200';
      case 'SUSPENSION':
        return 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200';
      case 'ECLAIRAGE':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'CARROSSERIE':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'AUTRE':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  }

  // ============================================================
  //  UTILITAIRES - GESTION DES FICHIERS
  // ============================================================
  /**
   * Réinitialise le formulaire à ses valeurs par défaut
   */
  private resetForm() {
    this.formData = {
      vehicule: null as any,
      conducteur: null as any,
      type_panne: 'MOTEUR',
      gravite: 'MOYENNE',
      description: '',
      date_panne: '',
      lieu_panne: '',
      statut: 'SIGNALEE',
      garage: ''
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
   * Gestionnaire de changement pour le filtre de véhicule
   * Convertit la valeur string en number
   */
  onVehiculeFilterChange(value: any) {
    this.selectedVehiculeFilter = Number(value);
    console.log(' Filtre véhicule changé:', this.selectedVehiculeFilter, 'Type:', typeof this.selectedVehiculeFilter);
    console.log(' Pannes filtrées:', this.filteredPannes.length);
  }

  /**
   * Gestionnaire de sélection de fichier PDF (facture)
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
        this.errors['facture'] = 'Seuls les fichiers PDF sont acceptés';
        input.value = ''; // Réinitialiser l'input
        this.selectedFile = null;
        this.selectedFileUrl = null;
      }
    }
  }

  /**
   * Obtenir l'URL de la facture pour visualisation
   * Gère différents formats d'URL retournés par le backend
   */
  getFactureUrl(panne: Panne): string | null {
    if (!panne.facture) return null;
    
    // Si facture est un objet File, retourner null (pas encore uploadée)
    if (typeof panne.facture !== 'string') return null;
    
    // Si l'URL commence déjà par http, la retourner telle quelle (URL complète du backend)
    if (panne.facture.startsWith('http')) {
      return panne.facture;
    }
    
    // Si l'URL commence par /, ajouter juste le préfixe du backend
    if (panne.facture.startsWith('/')) {
      return `http://localhost:8000${panne.facture}`;
    }
    
    // Sinon, c'est juste un nom de fichier - construire l'URL complète avec /media/
    return `http://localhost:8000/media/${panne.facture}`;
  }

  /**
   * Imprimer la facture PDF
   * Ouvre le PDF dans un nouvel onglet et déclenche l'impression
   */
  printFacture(panne: Panne): void {
    const factureUrl = this.getFactureUrl(panne);
    if (factureUrl) {
      // Ouvrir le PDF dans un nouvel onglet
      const printWindow = window.open(factureUrl, '_blank');
      
      // Déclencher l'impression une fois le PDF chargé
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      }
    }
  }

  /**
   * Obtenir l'URL du fichier sélectionné pour prévisualisation
   */
  getSelectedFileUrl(): string | null {
    return this.selectedFileUrl;
  }

  // ============================================================
  //  UTILITAIRES - STATISTIQUES
  // ============================================================
  /**
   * Compte le nombre de pannes pour un véhicule donné
   * @param vehiculeId ID du véhicule
   * @returns Nombre de pannes
   */
  getPanneCountForVehicule(vehiculeId: number): number {
    return this.pannes.filter(p => p.vehicule === vehiculeId).length;
  }

  /**
   * Obtient la dernière panne pour un véhicule donné
   * @param vehiculeId ID du véhicule
   * @returns La dernière panne ou null
   */
  getDernierePanne(vehiculeId: number): Panne | null {
    const pannesVehicule = this.pannes
      .filter(p => p.vehicule === vehiculeId)
      .sort((a, b) => new Date(b.date_panne).getTime() - new Date(a.date_panne).getTime());
    
    return pannesVehicule.length > 0 ? pannesVehicule[0] : null;
  }

  /**
   * Calcule le nombre de jours depuis la panne
   * @param panne La panne
   * @returns Nombre de jours
   */
  getJoursDepuisSignalement(panne: Panne): number {
    if (!panne.date_panne) return 0;
    const datePanne = new Date(panne.date_panne);
    const aujourdhui = new Date();
    // Mettre les deux dates à minuit pour comparer seulement les jours
    datePanne.setHours(0, 0, 0, 0);
    aujourdhui.setHours(0, 0, 0, 0);
    return Math.floor((aujourdhui.getTime() - datePanne.getTime()) / (1000 * 60 * 60 * 24));
  }

  /**
   * Vérifie si une panne est en retard (plus de 7 jours non réparée)
   * @param panne La panne
   * @returns true si en retard
   */
  isEnRetard(panne: Panne): boolean {
    if (panne.statut === 'REPAREE' || panne.statut === 'NON_REPARABLE') return false;
    return this.getJoursDepuisSignalement(panne) > 7;
  }

  /**
   * Calcule la durée de réparation (du signalement jusqu'à la réparation)
   * @param panne La panne
   * @returns Nombre de jours ou null si pas réparée
   */
  getDureeReparation(panne: Panne): number | null {
    // Si le backend fournit déjà la durée, l'utiliser
    if (panne.duree_reparation !== undefined && panne.duree_reparation !== null) {
      return panne.duree_reparation;
    }
    
    // Calculer seulement si la panne est réparée
    if (panne.statut !== 'REPAREE') {
      return null;
    }
    
    // Calculer la durée entre date_panne et aujourd'hui
    // (approximation car nous n'avons pas la date exacte de réparation)
    const dateDebut = new Date(panne.date_panne);
    const dateFin = new Date(); // Aujourd'hui
    
    // Normaliser à minuit pour calculer en jours complets
    dateDebut.setHours(0, 0, 0, 0);
    dateFin.setHours(0, 0, 0, 0);
    
    const dureeJours = Math.floor((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));
    return dureeJours >= 0 ? dureeJours : null;
  }

  /**
   * Bascule l'affichage de la date de réparation pour une panne donnée.
   * 
   * FONCTIONNEMENT :
   * ----------------
   * 1. Reçoit l'ID de la panne dont on veut voir/cacher la date de réparation
   * 2. Vérifie l'état actuel (visible ou caché) dans datesReparationVisibles
   * 3. Inverse l'état : si visible -> caché, si caché -> visible
   * 4. Met à jour l'objet datesReparationVisibles
   * 
   * EXEMPLE :
   * - Avant: datesReparationVisibles = { 5: true }
   * - Appel: toggleDateReparation(5)
   * - Après: datesReparationVisibles = { 5: false }
   * 
   * @param panneId - L'ID de la panne concernée
   */
  toggleDateReparation(panneId: number): void {
    // Inverse l'état : si true devient false, si false (ou undefined) devient true
    this.datesReparationVisibles[panneId] = !this.datesReparationVisibles[panneId];
  }

  /**
   * Vérifie si la date de réparation est visible pour une panne donnée.
   * 
   * @param panneId - L'ID de la panne à vérifier
   * @returns true si la date est visible, false sinon
   */
  isDateReparationVisible(panneId: number): boolean {
    return this.datesReparationVisibles[panneId] || false;
  }

  /**
   * Fonction de comparaison pour les selects
   * Force Angular à comparer les valeurs numériques correctement
   */
  compareById(a: any, b: any): boolean {
    return a === b || Number(a) === Number(b);
  }

  /**
   * Convertit une date ISO (ex: 2025-12-29T10:30:00Z) en format YYYY-MM-DD
   * pour les inputs HTML de type date
   */
  private convertToDateInputFormat(dateString: string): string {
    if (!dateString) return '';
    
    // Extraire uniquement la partie date (YYYY-MM-DD) depuis le format ISO
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  }
}
