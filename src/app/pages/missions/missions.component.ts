import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MissionService, MissionList, MissionDetail, MissionPayload } from '../../shared/services/mission.service';
import { VehiculeService, Vehicule } from '../../shared/services/vehicule.service';
import { ConducteurService, Conducteur } from '../../shared/services/conducteur.service';
import { DirectionService, Direction } from '../../shared/services/direction.service';
import { DataRefreshService } from '../../shared/services/data-refresh.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';

@Component({
  selector: 'app-missions',
  standalone: true,
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, ComponentCardComponent, ModalComponent],
  templateUrl: './missions.component.html',
  styles: ``
})
export class MissionsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  missions: MissionList[] = [];
  vehicules: Vehicule[] = [];
  conducteurs: Conducteur[] = [];
  directions: Direction[] = [];

  searchTerm: string = '';
  isLoading: boolean = false;

  /** Colonne de tri actuelle */
  sortColumn: string = 'date_debut';
  
  /** Direction du tri (asc = ascendant, desc = descendant) */
  sortDirection: 'asc' | 'desc' = 'desc';

  showModal: boolean = false;
  showDeleteModal: boolean = false;
  isEditMode: boolean = false;
  selectedMission: MissionList | null = null;

  formData: MissionPayload = {
    date_debut: '',
    date_fin: '',
    chef_mission: '',
    lieu: '',
    direction_id: 0,
    conducteur_id: 0,
    vehicule_id: 0
  };

  errors: { [key: string]: string } = {};
  
  /** Message de succès */
  successMessage: string = '';
  
  /** Message d'erreur global */
  errorMessage: string = '';

  constructor(
    private missionService: MissionService,
    private vehiculeService: VehiculeService,
    private conducteurService: ConducteurService,
    private directionService: DirectionService,
    private dataRefreshService: DataRefreshService
  ) {}

  ngOnInit() {
    this.loadData();
    
    // Rafraîchir automatiquement la liste toutes les 5 minutes
    // pour s'assurer que la disponibilité des conducteurs est à jour
    setInterval(() => {
      console.log('🔄 [MissionsComponent] Rafraîchissement automatique (5 min)');
      this.loadData();
    }, 5 * 60 * 1000); // 5 minutes
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Charge toutes les données nécessaires (missions, véhicules, conducteurs, directions)
   */
  loadData() {
    this.isLoading = true;

    forkJoin({
      missions: this.missionService.getAll(),
      vehicules: this.vehiculeService.getAll(),
      conducteurs: this.conducteurService.getAll(), // Tous les conducteurs pour affichage
      directions: this.directionService.getAll()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.missions = data.missions;
          this.vehicules = data.vehicules;
          this.conducteurs = data.conducteurs;
          this.directions = data.directions;
          this.isLoading = false;

          console.log('✅ Missions chargées:', this.missions);
          console.log('✅ Véhicules chargés:', this.vehicules.length);
          console.log('✅ Conducteurs chargés:', this.conducteurs.length);
          console.log('✅ Directions chargées:', this.directions.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement données:', error);
          this.isLoading = false;
        }
      });
  }

  /**
   * Charge uniquement les conducteurs disponibles pour la création de mission
   * Un conducteur est disponible s'il n'a pas de mission en cours
   */
  loadConducteursDisponibles() {
    this.conducteurService.getDisponibles()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (conducteurs) => {
          this.conducteurs = conducteurs;
          console.log('✅ Conducteurs disponibles chargés:', this.conducteurs.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement conducteurs disponibles:', error);
        }
      });
  }

  /**
   * Charge uniquement les véhicules disponibles pour la création de mission
   * Un véhicule est disponible s'il n'a pas de mission en cours ET pas de panne grave/critique
   */
  loadVehiculesDisponibles() {
    this.vehiculeService.getDisponibles()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vehicules) => {
          this.vehicules = vehicules;
          console.log('✅ Véhicules disponibles chargés:', this.vehicules.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement véhicules disponibles:', error);
        }
      });
  }

  /**
   * Filtre les missions selon le terme de recherche
   */
  get filtered() {
    let result = this.missions;
    
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(m =>
        m.lieu.toLowerCase().includes(term) ||
        m.chef_mission.toLowerCase().includes(term) ||
        m.direction_libelle?.toLowerCase().includes(term) ||
        m.vehicule_immat?.toLowerCase().includes(term) ||
        m.conducteur_nom?.toLowerCase().includes(term) ||
        m.conducteur_prenom?.toLowerCase().includes(term)
      );
    }
    
    return this.sortData(result);
  }

  /**
   * Trie les données selon la colonne et la direction
   */
  sortData(data: MissionList[]): MissionList[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'lieu':
          comparison = a.lieu.localeCompare(b.lieu);
          break;
        case 'chef_mission':
          comparison = a.chef_mission.localeCompare(b.chef_mission);
          break;
        case 'vehicule':
          comparison = (a.vehicule_immat || '').localeCompare(b.vehicule_immat || '');
          break;
        case 'date_debut':
          const dateDebutA = new Date(a.date_debut).getTime();
          const dateDebutB = new Date(b.date_debut).getTime();
          comparison = dateDebutA - dateDebutB;
          break;
        case 'date_fin':
          const dateFinA = new Date(a.date_fin).getTime();
          const dateFinB = new Date(b.date_fin).getTime();
          comparison = dateFinA - dateFinB;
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

  /**
   * Ouvre le modal de création
   */
  openCreateModal() {
    this.isEditMode = false;
    this.resetForm();
    // Charger uniquement les conducteurs et véhicules disponibles pour une nouvelle mission
    this.loadConducteursDisponibles();
    this.loadVehiculesDisponibles();
    this.showModal = true;
  }

  /**
   * Ouvre le modal d'édition
   * Charge d'abord les détails complets de la mission
   */
  openEditModal(mission: MissionList) {
    if (!mission.id) return;

    this.isEditMode = true;
    this.selectedMission = mission;

    // Pour l'édition, charger tous les conducteurs et véhicules (y compris ceux déjà assignés)
    forkJoin({
      conducteurs: this.conducteurService.getAll(),
      vehicules: this.vehiculeService.getAll()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.conducteurs = data.conducteurs;
          this.vehicules = data.vehicules;
          console.log('✅ Tous les conducteurs et véhicules chargés pour édition');
        }
      });

    // Charger les détails complets de la mission
    this.missionService.getMissionById(mission.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (missionDetail) => {
          this.openEditModalWithData(missionDetail);
        },
        error: (error) => {
          console.error('❌ Erreur chargement mission:', error);
        }
      });
  }

  /**
   * Pré-remplit le formulaire avec les données de la mission
   */
  private openEditModalWithData(mission: MissionDetail) {
    this.formData = {
      date_debut: this.convertToDateInputFormat(mission.date_debut),
      date_fin: this.convertToDateInputFormat(mission.date_fin),
      chef_mission: mission.chef_mission,
      lieu: mission.lieu,
      direction_id: mission.direction?.id || 0,
      conducteur_id: mission.conducteur?.id || 0,
      vehicule_id: mission.vehicule?.id || 0
    };

    this.showModal = true;

    console.log('📝 Formulaire pré-rempli:', this.formData);
  }

  /**
   * Convertit une date ISO en format YYYY-MM-DD pour les inputs HTML
   */
  convertToDateInputFormat(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Valide le formulaire
   */
  validateForm(): boolean {
    this.errors = {};

    if (!this.formData.date_debut) {
      this.errors['date_debut'] = 'Date de début requise';
    }
    if (!this.formData.date_fin) {
      this.errors['date_fin'] = 'Date de fin requise';
    }
    if (!this.formData.chef_mission.trim()) {
      this.errors['chef_mission'] = 'Chef de mission requis';
    }
    if (!this.formData.lieu.trim()) {
      this.errors['lieu'] = 'Lieu requis';
    }
    if (!this.formData.direction_id || this.formData.direction_id === 0) {
      this.errors['direction_id'] = 'Direction requise';
    }
    if (!this.formData.conducteur_id || this.formData.conducteur_id === 0) {
      this.errors['conducteur_id'] = 'Conducteur requis';
    }
    if (!this.formData.vehicule_id || this.formData.vehicule_id === 0) {
      this.errors['vehicule_id'] = 'Véhicule requis';
    }

    // Validation des dates
    if (this.formData.date_debut && this.formData.date_fin) {
      const debut = new Date(this.formData.date_debut);
      const fin = new Date(this.formData.date_fin);
      if (fin < debut) {
        this.errors['date_fin'] = 'La date de fin doit être après la date de début';
      }
    }

    return Object.keys(this.errors).length === 0;
  }

  /**
   * Sauvegarde les données (création ou modification)
   */
  saveData() {
    if (!this.validateForm()) {
      console.log('❌ Validation échouée:', this.errors);
      return;
    }

    // Convertir les dates en format ISO avec heure
    const payload: MissionPayload = {
      ...this.formData,
      date_debut: new Date(this.formData.date_debut + 'T00:00:00').toISOString(),
      date_fin: new Date(this.formData.date_fin + 'T23:59:59').toISOString()
    };

    console.log('💾 Payload envoyé:', payload);

    if (this.isEditMode && this.selectedMission?.id) {
      // Modification
      this.missionService.updateMission(this.selectedMission.id, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedMission) => {
            console.log('✅ Mission modifiée:', updatedMission);
            this.loadData(); // Recharger toutes les données (missions + conducteurs mis à jour)
            this.dataRefreshService.notifyConducteurChange(); // Notifier les autres composants
            this.closeModal();
            this.successMessage = 'Mission modifiée avec succès !';
            setTimeout(() => this.successMessage = '', 3000);
            console.log('🔄 Disponibilité du conducteur mise à jour automatiquement');
          },
          error: (error) => {
            console.error('❌ Erreur modification:', error);
            this.errorMessage = 'Erreur lors de la modification de la mission';
            setTimeout(() => this.errorMessage = '', 5000);
          }
        });
    } else {
      // Création
      this.missionService.createMission(payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (newMission) => {
            console.log('✅ Mission créée:', newMission);
            this.loadData(); // Recharger toutes les données (missions + conducteurs mis à jour)
            this.dataRefreshService.notifyConducteurChange(); // Notifier les autres composants
            this.closeModal();
            this.successMessage = 'Mission créée avec succès !';
            setTimeout(() => this.successMessage = '', 3000);
            console.log('🔄 Disponibilité du conducteur mise à jour automatiquement');
          },
          error: (error) => {
            console.error('❌ Erreur création:', error);
            this.errorMessage = 'Erreur lors de la création de la mission';
            setTimeout(() => this.errorMessage = '', 5000);
          }
        });
    }
  }

  /**
   * Ouvre le modal de confirmation de suppression
   */
  openDeleteModal(mission: MissionList) {
    this.selectedMission = mission;
    this.showDeleteModal = true;
  }

  /**
   * Supprime la mission
   */
  deleteData() {
    if (!this.selectedMission?.id) return;

    this.missionService.deleteMission(this.selectedMission.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('✅ Mission supprimée');
          this.loadData(); // Recharger toutes les données (missions + conducteurs mis à jour)
          this.dataRefreshService.notifyConducteurChange(); // Notifier les autres composants
          this.closeDeleteModal();
          this.successMessage = 'Mission supprimée avec succès !';
          setTimeout(() => this.successMessage = '', 3000);
          console.log('🔄 Disponibilité du conducteur mise à jour automatiquement');
        },
        error: (error) => {
          console.error('❌ Erreur suppression:', error);
          this.errorMessage = 'Erreur lors de la suppression de la mission';
          setTimeout(() => this.errorMessage = '', 5000);
          this.closeDeleteModal();
        }
      });
  }

  /**
   * Ferme le modal d'édition/création
   */
  closeModal() {
    this.showModal = false;
    this.resetForm();
  }

  /**
   * Ferme le modal de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedMission = null;
  }

  /**
   * Réinitialise le formulaire
   */
  private resetForm() {
    this.formData = {
      date_debut: '',
      date_fin: '',
      chef_mission: '',
      lieu: '',
      direction_id: 0,
      conducteur_id: 0,
      vehicule_id: 0
    };
    this.errors = {};
    this.selectedMission = null;
  }

  /**
   * Fonction de comparaison pour les selects
   */
  compareById(item1: any, item2: any): boolean {
    return item1 && item2 && item1 === item2;
  }
}
