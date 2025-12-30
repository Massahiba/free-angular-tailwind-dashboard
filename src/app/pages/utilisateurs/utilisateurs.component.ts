import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UtilisateurService, Utilisateur, UtilisateurPayload } from '../../shared/services/utilisateur.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { BadgeComponent } from '../../shared/components/ui/badge/badge.component';
import { ModalComponent } from '../../shared/components/ui/modal/modal.component';
import { FormFieldComponent } from '../../shared/components/ui/form-field/form-field.component';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-utilisateurs',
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
  templateUrl: './utilisateurs.component.html',
  styles: ``
})
export class UtilisateursComponent implements OnInit, OnDestroy {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  /**  Liste complète des utilisateurs chargés de l'API */
  utilisateurs: Utilisateur[] = [];
  
  /** Indicateur de chargement (pour afficher un spinner) */
  isLoading: boolean = false;
  
  /**  Message d'erreur global */
  errorMessage: string = '';

  /** Message de succès */
  successMessage: string = '';
  
  /**  Terme de recherche entré par l'utilisateur */
  searchTerm: string = '';
  
  // Propriétés de tri
  sortColumn: string = 'username';
  sortDirection: 'asc' | 'desc' = 'asc';
  
  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  /**  Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /** Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /**  Flag pour savoir si on est en mode édition ou création */
  isEditMode: boolean = false;
  
  /**  L'utilisateur actuellement sélectionné (pour édition/suppression) */
  selectedUtilisateur: Utilisateur | null = null;
  
  // ============================================================
  //  DONNÉES DU FORMULAIRE
  // ============================================================
  /**  Objet formulaire - contient les données saisies par l'utilisateur */
  formData: Partial<UtilisateurPayload> = {
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    telephone: '',
    is_active: true,
    is_staff: false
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

  constructor(private utilisateurService: UtilisateurService) {}

  ngOnInit() {
    //  Au chargement du composant, charger la liste des utilisateurs
    this.loadUtilisateurs();
  }

  ngOnDestroy() {
    //  Nettoyer tous les subscriptions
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

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================
  /**
   *  Charge tous les utilisateurs depuis l'API Django
   * Utilise des Observables avec RxJS
   */
  loadUtilisateurs() {
    this.isLoading = true;
    this.errorMessage = '';

    this.utilisateurService.getUtilisateurs()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          console.log('Données reçues de l\'API:', data);
          console.log('Type des données:', typeof data);
          console.log('Est un tableau?', Array.isArray(data));
          
          // Vérifier que data est bien un tableau
          if (Array.isArray(data)) {
            this.utilisateurs = data;
          } else {
            console.error('Les données reçues ne sont pas un tableau:', data);
            this.utilisateurs = [];
            this.errorMessage = 'Format de données invalide ';
          }
          
          this.isLoading = false;
          console.log('Utilisateurs chargés:', this.utilisateurs.length, 'utilisateurs');
        },
        error: (error) => {
          console.error('Erreur lors du chargement:', error);
          this.errorMessage = 'Impossible de charger les utilisateurs.';
          this.utilisateurs = []; // S'assurer que c'est un tableau vide
          this.isLoading = false;
        }
      });
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================
  /**
   *  Filtre les utilisateurs en fonction du terme de recherche
   * Recherche dans: first_name, last_name, email, username
   * @returns Liste filtrée des utilisateurs
   */
  get filteredUtilisateurs(): Utilisateur[] {
    let filtered = this.utilisateurs;
    
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(u =>
        (u.first_name?.toLowerCase().includes(term) || false) ||
        (u.last_name?.toLowerCase().includes(term) || false) ||
        (u.email.toLowerCase().includes(term)) ||
        (u.username.toLowerCase().includes(term))
      );
    }
    
    return this.sortData(filtered);
  }

  sortData(data: Utilisateur[]): Utilisateur[] {
    return [...data].sort((a, b) => {
      let comparison = 0;

      switch (this.sortColumn) {
        case 'username':
          comparison = a.username.localeCompare(b.username);
          break;
        case 'first_name':
          comparison = (a.first_name || '').localeCompare(b.first_name || '');
          break;
        case 'last_name':
          comparison = (a.last_name || '').localeCompare(b.last_name || '');
          break;
        case 'email':
          comparison = a.email.localeCompare(b.email);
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
   *  Ouvre la modale de création d'un nouvel utilisateur
   */
  openCreateModal() {
    this.isEditMode = false;
    this.selectedUtilisateur = null;
    this.resetForm();
    this.errors = {};
    this.showModal = true;
  }

  /**
   *  Ouvre la modale d'édition d'un utilisateur existant
   * @param utilisateur L'utilisateur à éditer
   */
  openEditModal(utilisateur: Utilisateur) {
    this.isEditMode = true;
    this.selectedUtilisateur = utilisateur;
    this.formData = {
      username: utilisateur.username || '',
      first_name: utilisateur.first_name || '',
      last_name: utilisateur.last_name || '',
      email: utilisateur.email || '',
      telephone: utilisateur.telephone || '',
      is_active: utilisateur.is_active ?? true,
      is_staff: utilisateur.is_staff ?? false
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
   * @param utilisateur L'utilisateur à supprimer
   */
  openDeleteModal(utilisateur: Utilisateur) {
    this.selectedUtilisateur = utilisateur;
    this.showDeleteModal = true;
  }

  /**
   *  Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedUtilisateur = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================
  /**
   * Valide tous les champs du formulaire
   * Vérifie: username, first_name, last_name, email (format valide)
   * @returns true si valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};
    
    // Validation du username
    if (!this.formData.username?.trim()) {
      this.errors['username'] = 'Le nom d\'utilisateur est requis';
    }
    
    // Validation du prénom (first_name)
    if (!this.formData.first_name?.trim()) {
      this.errors['first_name'] = 'Le prénom est requis';
    }
    
    // Validation du nom (last_name)
    if (!this.formData.last_name?.trim()) {
      this.errors['last_name'] = 'Le nom est requis';
    }
    
    // Validation de l'email
    if (!this.formData.email?.trim()) {
      this.errors['email'] = 'L\'email est requis';
    } else if (!this.isValidEmail(this.formData.email)) {
      this.errors['email'] = 'Format email invalide (exemple: user@domain.com)';
    }
    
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

  /**
   *  Vérifie si l'email a un format valide
   * @param email Email à valider
   * @returns true si valide
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // ============================================================
  //  OPÉRATIONS CRUD
  // ============================================================
  /**
   *  Sauvegarde un utilisateur (création ou édition)
   * - En CRÉATION: envoie POST à l'API Django
   * - En ÉDITION: envoie PUT à l'API Django
   */
  saveUtilisateur() {
    // Validation obligatoire
    if (!this.validateForm()) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Ajouter l'indicatif +226 au numéro de téléphone (sans espaces pour la base de données)
    const dataToSend = {
      ...this.formData,
      telephone: this.formData.telephone 
        ? `+226${this.formData.telephone.replace(/\s/g, '')}` 
        : this.formData.telephone
    };

    if (this.isEditMode && this.selectedUtilisateur?.id) {
      //  MODE ÉDITION - PUT request
      this.utilisateurService.updateUtilisateur(this.selectedUtilisateur.id, dataToSend)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedUser) => {
            // Mettre à jour la liste locale
            const index = this.utilisateurs.findIndex(u => u.id === updatedUser.id);
            if (index !== -1) {
              this.utilisateurs[index] = updatedUser;
            }
            this.successMessage = '✅ Utilisateur modifié avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log('Utilisateur mis à jour:', updatedUser);
          },
          error: (error) => {
            console.error(' Erreur lors de la modification:', error);
            this.errorMessage = '❌ Erreur lors de la modification de l\'utilisateur';
            this.isLoading = false;
          }
        });
    } else {
      //  MODE CRÉATION - POST request
      this.utilisateurService.createUtilisateur(dataToSend as UtilisateurPayload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (newUser) => {
            // Ajouter à la liste locale
            this.utilisateurs.push(newUser);
            this.successMessage = '✅ Utilisateur créé avec succès!';
            this.isLoading = false;
            this.closeModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Utilisateur créé:', newUser);
          },
          error: (error) => {
            console.error(' Erreur lors de la création:', error);
            this.errorMessage = '❌ Erreur lors de la création de l\'utilisateur';
            this.isLoading = false;
          }
        });
    }
  }

  /**
   *  Supprime un utilisateur de la liste
   * Confirmation requise via modale
   */
  deleteUtilisateur() {
    if (this.selectedUtilisateur?.id) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      this.utilisateurService.deleteUtilisateur(this.selectedUtilisateur.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            // Retirer de la liste locale
            this.utilisateurs = this.utilisateurs.filter(u => u.id !== this.selectedUtilisateur?.id);
            this.successMessage = '✅ Utilisateur supprimé avec succès!';
            this.isLoading = false;
            this.closeDeleteModal();
            // Masquer le message après 3 secondes
            setTimeout(() => { this.successMessage = ''; }, 3000);
            console.log(' Utilisateur supprimé');
          },
          error: (error) => {
            console.error(' Erreur lors de la suppression:', error);
            this.errorMessage = '❌Erreur lors de la suppression de l\'utilisateur';
            this.isLoading = false;
          }
        });
    }
  }

  // ============================================================
  //  STYLE DYNAMIQUE (BADGES)
  // ============================================================
  /**
   *  Retourne la couleur du badge en fonction du type de permissions
   * is_superuser = Rouge (admin), is_staff = Orange, sinon = Bleu (user)
   */
  getRoleBadgeColor(utilisateur: Utilisateur): 'success' | 'warning' | 'error' | 'info' {
    if (utilisateur.is_superuser) {
      return 'error';      //  Rouge pour superuser
    } else if (utilisateur.is_staff) {
      return 'warning';    //  Orange pour staff
    } else {
      return 'info';       //  Bleu pour user
    }
  }

  /**
   *  Retourne le label du rôle pour affichage
   */
  getRoleLabel(utilisateur: Utilisateur): string {
    if (utilisateur.is_superuser) {
      return 'Superuser';
    } else if (utilisateur.is_staff) {
      return 'Staff';
    } else {
      return 'User';
    }
  }

  /**
   *  Retourne la couleur du badge en fonction du statut
   * is_active = true (Vert), is_active = false (Rouge)
   */
  getStatutBadgeColor(isActive: boolean): 'success' | 'error' {
    return isActive ? 'success' : 'error';
  }

  /**
   * Retourne le label du statut
   */
  getStatutLabel(isActive: boolean): string {
    return isActive ? 'Actif' : 'Inactif';
  }

  // ============================================================
  //  UTILITAIRES
  // ============================================================
  /**
   *  Réinitialise le formulaire à ses valeurs par défaut
   */
  private resetForm() {
    this.formData = {
      username: '',
      first_name: '',
      last_name: '',
      email: '',
      telephone: '',
      is_active: true,
      is_staff: false
    };
    this.errors = {};
  }
}
