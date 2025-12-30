import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { 
  DotationCarburantService, 
  DotationCarburant, 
  DotationCarburantPayload 
} from '../../shared/services/dotation-carburant.service';
import { VehiculeService, Vehicule } from '../../shared/services/vehicule.service';
import { MissionService, MissionList } from '../../shared/services/mission.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { BadgeComponent } from '../../shared/components/ui/badge/badge.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';
import { FormFieldComponent } from '../../shared/components/ui/form-field/form-field.component';

/**
 * Composant de gestion des dotations de carburant
 * Permet de créer, afficher, modifier et supprimer des dotations
 */
@Component({
  selector: 'app-dotations-carburant',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    PageBreadcrumbComponent, 
    ComponentCardComponent, 
    BadgeComponent, 
    ModalComponent, 
    FormFieldComponent
  ],
  templateUrl: './dotations-carburant.component.html',
  styles: ``
})
export class DotationsCarburantComponent implements OnInit, OnDestroy {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  
  /** Liste complète des dotations chargées depuis l'API */
  dotations: DotationCarburant[] = [];
  
  /** Liste des véhicules disponibles pour le select */
  vehicules: Vehicule[] = [];
  
  /** Liste des missions disponibles pour le select */
  missions: MissionList[] = [];
  
  /** Indicateur de chargement (affiche un spinner pendant les requêtes) */
  isLoading: boolean = false;
  
  /** Message d'erreur global */
  errorMessage: string = '';
  
  /** Message de succès */
  successMessage: string = '';
  
  /** Filtre par véhicule (0 = tous) */
  private _selectedVehiculeFilter: number = 0;
  
  /** Filtre par type de dotation ('ALL' = toutes) */
  private _selectedTypeFilter: string = 'ALL';

  /** Colonne de tri actuelle */
  sortColumn: string = 'date_creation';
  
  /** Direction du tri (asc = ascendant, desc = descendant) */
  sortDirection: 'asc' | 'desc' = 'desc';

  get selectedVehiculeFilter(): number {
    return this._selectedVehiculeFilter;
  }
  
  set selectedVehiculeFilter(value: number) {
    this._selectedVehiculeFilter = Number(value);
  }

  get selectedTypeFilter(): string {
    return this._selectedTypeFilter;
  }
  
  set selectedTypeFilter(value: string) {
    this._selectedTypeFilter = value;
  }

  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  
  /** Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /** Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /** Flag pour savoir si on est en mode édition (true) ou création (false) */
  isEditMode: boolean = false;
  
  /** Dotation actuellement sélectionnée pour édition ou suppression */
  selectedDotation: DotationCarburant | null = null;

  // ============================================================
  //  DONNÉES DU FORMULAIRE
  // ============================================================
  
  /** Objet formulaire - contient les données saisies par l'utilisateur */
  formData: Partial<DotationCarburantPayload> = {
    vehicule: 0,
    montant: '',
    type_dotation: 'VILLE',
    mission: null
  };

  /** Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};
  
  /** Subject pour gérer les unsubscribe */
  private destroy$ = new Subject<void>();

  constructor(
    private dotationService: DotationCarburantService,
    private vehiculeService: VehiculeService,
    private missionService: MissionService
  ) {}

  ngOnInit() {
    this.loadData();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================

  /**
   * Charge toutes les données nécessaires (dotations, véhicules, missions)
   */
  loadData() {
    this.isLoading = true;
    this.errorMessage = '';

    // Charger dotations, véhicules et missions en parallèle
    forkJoin({
      dotations: this.dotationService.getAll(),
      vehicules: this.vehiculeService.getAll(),
      missions: this.missionService.getAll()
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (results) => {
        this.dotations = results.dotations.results;
        this.vehicules = results.vehicules;  // Déjà un tableau, pas de .results
        this.missions = results.missions;    // Déjà un tableau, pas de .results
        this.isLoading = false;
        console.log('✅ Dotations chargées:', this.dotations.length);
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement:', error);
        this.errorMessage = 'Erreur lors du chargement des données';
        this.isLoading = false;
      }
    });
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================

  /**
   * Retourne la liste filtrée des dotations selon les critères de recherche
   */
  get filtered(): DotationCarburant[] {
    let result = this.dotations;

    // Filtre par type de dotation (ALL = tous)
    if (this.selectedTypeFilter && this.selectedTypeFilter !== 'ALL') {
      result = result.filter(d => d.type_dotation === this.selectedTypeFilter);
    }

    // Filtre par véhicule (0 = tous)
    if (this.selectedVehiculeFilter && this.selectedVehiculeFilter !== 0) {
      const vehiculeFilterId = Number(this.selectedVehiculeFilter);
      result = result.filter(d => Number(d.vehicule) === vehiculeFilterId);
    }

    // Tri des résultats
    return this.sortData(result);
  }

  /**
   * Trie les données selon la colonne et la direction
   */
  sortData(data: DotationCarburant[]): DotationCarburant[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'vehicule':
          comparison = (a.vehicule_immat || '').localeCompare(b.vehicule_immat || '');
          break;
        case 'montant':
          comparison = Number(a.montant) - Number(b.montant);
          break;
        case 'type':
          comparison = a.type_dotation.localeCompare(b.type_dotation);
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
      // Si on clique sur la même colonne, inverser la direction
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // Nouvelle colonne, trier en ordre descendant par défaut
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
  }

  /**
   * Méthode appelée quand les filtres changent (pour forcer le rafraîchissement)
   */
  applyFilters() {
    // Cette méthode est appelée pour déclencher la détection de changement
    // Le getter 'filtered' sera automatiquement recalculé
  }

  // ============================================================
  //  GESTION DES MODALES
  // ============================================================

  /**
   * Ouvre la modale en mode création
   */
  openCreateModal() {
    this.isEditMode = false;
    this.selectedDotation = null;
    this.resetForm();
    this.showModal = true;
  }

  /**
   * Ouvre la modale en mode édition avec les données de la dotation
   */
  openEditModal(dotation: DotationCarburant) {
    this.isEditMode = true;
    this.selectedDotation = dotation;
    this.formData = {
      vehicule: dotation.vehicule,
      montant: dotation.montant,
      type_dotation: dotation.type_dotation,
      mission: dotation.mission || null
    };
    this.showModal = true;
  }

  /**
   * Ferme la modale de création/édition
   */
  closeModal() {
    this.showModal = false;
    this.resetForm();
  }

  /**
   * Ouvre la modale de confirmation de suppression
   */
  openDeleteModal(dotation: DotationCarburant) {
    this.selectedDotation = dotation;
    this.showDeleteModal = true;
  }

  /**
   * Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedDotation = null;
  }

  // ============================================================
  //  VALIDATION
  // ============================================================

  /**
   * Valide les données du formulaire
   * @returns true si le formulaire est valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};

    // Véhicule obligatoire UNIQUEMENT si type VILLE
    if (this.formData.type_dotation === 'VILLE') {
      if (!this.formData.vehicule || this.formData.vehicule === 0) {
        this.errors['vehicule'] = 'Veuillez sélectionner un véhicule';
      }
    }

    const montant = Number(this.formData.montant);
    if (!this.formData.montant || montant <= 0) {
      this.errors['montant'] = 'Le montant doit être supérieur à 0';
    }

    if (!this.formData.type_dotation) {
      this.errors['type_dotation'] = 'Type de dotation requis';
    }

    // Si type MISSION, la mission est obligatoire
    if (this.formData.type_dotation === 'MISSION' && !this.formData.mission) {
      this.errors['mission'] = 'La mission est obligatoire pour une dotation de type MISSION';
    }

    return Object.keys(this.errors).length === 0;
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================

  /**
   * Sauvegarde une dotation (création ou modification)
   */
  saveData() {
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Préparer les données à envoyer
    let vehiculeId: number;
    
    if (this.formData.type_dotation === 'MISSION') {
      // Pour une mission, récupérer le véhicule de la mission sélectionnée
      const selectedMission = this.missions.find(m => m.id === Number(this.formData.mission));
      console.log('🔍 Mission sélectionnée:', selectedMission);
      console.log('🚗 Véhicule de la mission:', selectedMission?.vehicule);
      
      if (!selectedMission) {
        this.errorMessage = 'Mission introuvable';
        this.isLoading = false;
        return;
      }
      
      if (!selectedMission.vehicule) {
        this.errorMessage = 'La mission sélectionnée n\'a pas de véhicule associé. Immatriculation: ' + (selectedMission.vehicule_immat || 'Non disponible');
        this.isLoading = false;
        return;
      }
      
      vehiculeId = selectedMission.vehicule;
    } else {
      // Pour une dotation VILLE, utiliser le véhicule sélectionné
      vehiculeId = Number(this.formData.vehicule);
    }

    const payload: DotationCarburantPayload = {
      vehicule: vehiculeId,
      montant: this.formData.montant!.toString(),
      type_dotation: this.formData.type_dotation!,
      mission: this.formData.type_dotation === 'MISSION' ? Number(this.formData.mission) : null
    };

    if (this.isEditMode && this.selectedDotation?.id) {
      // MODE ÉDITION
      this.dotationService.update(this.selectedDotation.id, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updated) => {
            // Mettre à jour la liste locale
            const index = this.dotations.findIndex(d => d.id === updated.id);
            if (index !== -1) {
              this.dotations[index] = updated;
            }
            this.successMessage = 'Dotation modifiée avec succès!';
            this.isLoading = false;
            this.closeModal();
            setTimeout(() => { this.successMessage = ''; }, 3000);
          },
          error: (error) => {
            console.error('Erreur modification:', error);
            this.handleError(error);
            this.isLoading = false;
          }
        });
    } else {
      // MODE CRÉATION
      this.dotationService.create(payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (created) => {
            this.dotations.push(created);
            this.successMessage = 'Dotation créée avec succès!';
            this.isLoading = false;
            this.closeModal();
            setTimeout(() => { this.successMessage = ''; }, 3000);
          },
          error: (error) => {
            console.error('Erreur création:', error);
            this.handleError(error);
            this.isLoading = false;
          }
        });
    }
  }

  /**
   * Supprime une dotation après confirmation
   */
  deleteData() {
    if (!this.selectedDotation?.id) return;

    this.isLoading = true;
    this.errorMessage = '';

    this.dotationService.delete(this.selectedDotation.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.dotations = this.dotations.filter(d => d.id !== this.selectedDotation?.id);
          this.successMessage = 'Dotation supprimée avec succès!';
          this.isLoading = false;
          this.closeDeleteModal();
          setTimeout(() => { this.successMessage = ''; }, 3000);
        },
        error: (error) => {
          console.error('Erreur suppression:', error);
          this.errorMessage = 'Erreur lors de la suppression';
          this.isLoading = false;
        }
      });
  }

  // ============================================================
  //  UTILITAIRES
  // ============================================================

  /**
   * Réinitialise le formulaire
   */
  private resetForm() {
    this.formData = {
      vehicule: 0,
      montant: '',
      type_dotation: 'VILLE',
      mission: null
    };
    this.errors = {};
    this.isEditMode = false;
    this.selectedDotation = null;
  }

  /**
   * Gère les erreurs de l'API
   */
  private handleError(error: any) {
    if (error.error && typeof error.error === 'object') {
      // Erreurs de validation par champ
      Object.keys(error.error).forEach(key => {
        if (Array.isArray(error.error[key])) {
          this.errors[key] = error.error[key][0];
        } else {
          this.errors[key] = error.error[key];
        }
      });
      this.errorMessage = 'Veuillez corriger les erreurs dans le formulaire';
    } else {
      this.errorMessage = error.error?.message || 'Une erreur est survenue';
    }
  }

  /**
   * Retourne la couleur du badge selon le type de dotation
   */
  getTypeBadgeColor(type: string): 'success' | 'info' {
    return type === 'MISSION' ? 'success' : 'info';
  }

  /**
   * Retourne le libellé du véhicule
   */
  getVehiculeLabel(vehicule: Vehicule): string {
    return vehicule.immatriculation;
  }

  /**
   * Retourne le libellé de la mission
   */
  getMissionLabel(mission: MissionList): string {
    return `${mission.lieu} (${new Date(mission.date_debut).toLocaleDateString()})`;
  }

  /**
   * Retourne les détails de la mission associée à une dotation
   * @param dotation La dotation dont on veut afficher la mission
   * @returns Les détails formatés de la mission ou '-' si pas de mission
   */
  getMissionDetails(dotation: DotationCarburant): string {
    // Si pas de type MISSION, retourner tiret
    if (dotation.type_dotation !== 'MISSION') {
      return '-';
    }

    // Si mission_info est fourni par le backend, l'utiliser
    if (dotation.mission_info) {
      return dotation.mission_info;
    }

    // Sinon, chercher la mission dans la liste locale
    if (dotation.mission) {
      const mission = this.missions.find(m => m.id === dotation.mission);
      if (mission) {
        return `${mission.lieu} | ${new Date(mission.date_debut).toLocaleDateString('fr-FR')} - ${new Date(mission.date_fin).toLocaleDateString('fr-FR')}`;
      }
    }

    return 'Mission non trouvée';
  }
}
