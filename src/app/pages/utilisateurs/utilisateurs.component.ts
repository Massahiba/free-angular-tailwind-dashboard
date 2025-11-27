import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UtilisateurService } from '../../shared/services/utilisateur.service';
import { PageBreadcrumbComponent } from '../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ComponentCardComponent } from '../../shared/components/common/component-card/component-card.component';
import { BadgeComponent } from '../../shared/components/ui/badge/badge.component';

// ============================================================
//  INTERFACE UTILISATEUR
// ============================================================
// Définie la structure de données d'un utilisateur
// Utilisée pour la validation des formulaires et le typage TypeScript
interface Utilisateur {
  id?: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  role: string;
  statut: 'actif' | 'inactif';
}

@Component({
  selector: 'app-utilisateurs',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    PageBreadcrumbComponent,
    ComponentCardComponent,
    BadgeComponent
  ],
  templateUrl: './utilisateurs.component.html',
  styles: ``
})
export class UtilisateursComponent implements OnInit {

  // ============================================================
  //  ÉTAT DES DONNÉES
  // ============================================================
  /** Liste complète des utilisateurs chargés du service */
  utilisateurs: Utilisateur[] = [];
  
  /** Indicateur de chargement (pour afficher un spinner) */
  isLoading: boolean = false;
  
  /** Terme de recherche entré par l'utilisateur */
  searchTerm: string = '';
  
  // ============================================================
  //  CONTRÔLE DES MODALES
  // ============================================================
  /** Affiche/cache la modale de création/édition */
  showModal: boolean = false;
  
  /** Affiche/cache la modale de confirmation de suppression */
  showDeleteModal: boolean = false;
  
  /** Flag pour savoir si on est en mode édition ou création */
  isEditMode: boolean = false;
  
  /** L'utilisateur actuellement sélectionné (pour édition/suppression) */
  selectedUtilisateur: Utilisateur | null = null;
  
  // ============================================================
  //  DONNÉES DU FORMULAIRE
  // ============================================================
  /** Objet formulaire - contient les données saisies par l'utilisateur */
  formData: Utilisateur = {
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    role: 'user',
    statut: 'actif'
  };
  
  // ============================================================
  //  GESTION DES ERREURS
  // ============================================================
  /** Dictionnaire stockant les messages d'erreur par champ */
  errors: { [key: string]: string } = {};

  constructor(private utilisateurService: UtilisateurService) {}

  ngOnInit() {
    // Au chargement du composant, charger la liste des utilisateurs
    this.loadUtilisateurs();
  }

  // ============================================================
  //  CHARGEMENT DES DONNÉES
  // ============================================================
  /**
   * Charge tous les utilisateurs depuis le service
   * À remplacer par un appel HTTP vers le backend
   */
  loadUtilisateurs() {
    this.isLoading = true;
    try {
      //  FUTURE: Remplacer par this.http.get('/api/utilisateurs')
      this.utilisateurs = this.utilisateurService.getUtilisateurs();
    } catch (error) {
      console.error('Erreur lors du chargement:', error);
      alert('Impossible de charger les utilisateurs');
    } finally {
      this.isLoading = false;
    }
  }

  // ============================================================
  //  FILTRAGE ET RECHERCHE
  // ============================================================
  /**
   * Filtre les utilisateurs en fonction du terme de recherche
   * Recherche dans: nom, prénom, email
   * @returns Liste filtrée des utilisateurs
   */
  get filteredUtilisateurs(): Utilisateur[] {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      return this.utilisateurs;
    }
    
    const term = this.searchTerm.toLowerCase();
    return this.utilisateurs.filter(u =>
      u.nom.toLowerCase().includes(term) ||
      u.prenom.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term)
    );
  }

  // ============================================================
  // 🪟 GESTION DES MODALES
  // ============================================================
  /**
   * Ouvre la modale de création d'un nouvel utilisateur
   */
  openCreateModal() {
    this.isEditMode = false;
    this.selectedUtilisateur = null;
    this.resetForm();
    this.showModal = true;
  }

  /**
   * Ouvre la modale d'édition d'un utilisateur existant
   * @param utilisateur L'utilisateur à éditer
   */
  openEditModal(utilisateur: Utilisateur) {
    this.isEditMode = true;
    this.selectedUtilisateur = utilisateur;
    this.formData = { ...utilisateur }; // Copie pour ne pas modifier l'original
    this.showModal = true;
  }

  /**
   * Ferme la modale de création/édition et réinitialise le formulaire
   */
  closeModal() {
    this.showModal = false;
    this.resetForm();
  }

  /**
   * Ouvre la modale de confirmation avant suppression
   * @param utilisateur L'utilisateur à supprimer
   */
  openDeleteModal(utilisateur: Utilisateur) {
    this.selectedUtilisateur = utilisateur;
    this.showDeleteModal = true;
  }

  /**
   * Ferme la modale de suppression
   */
  closeDeleteModal() {
    this.showDeleteModal = false;
    this.selectedUtilisateur = null;
  }

  // ============================================================
  //  VALIDATION DU FORMULAIRE
  // ============================================================
  /*
   * Valide tous les champs du formulaire
   * Vérifie: nom, prénom, email (format valide)
   * @returns true si valide, false sinon
   */
  validateForm(): boolean {
    this.errors = {};
    
    // Validation du nom
    if (!this.formData.nom.trim()) {
      this.errors['nom'] = 'Le nom est requis';
    }
    
    // Validation du prénom
    if (!this.formData.prenom.trim()) {
      this.errors['prenom'] = 'Le prénom est requis';
    }
    
    // Validation de l'email
    if (!this.formData.email.trim()) {
      this.errors['email'] = 'L\'email est requis';
    } else if (!this.isValidEmail(this.formData.email)) {
      this.errors['email'] = 'Format email invalide (exemple: user@domain.com)';
    }
    
    return Object.keys(this.errors).length === 0;
  }

  /*
   * Vérifie si l'email a un format valide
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
   * Sauvegarde un utilisateur (création ou édition)
   * - En CRÉATION: génère un nouvel ID et ajoute à la liste
   * - En ÉDITION: met à jour l'utilisateur existant
   */
  saveUtilisateur() {
    // Validation obligatoire
    if (!this.validateForm()) {
      return;
    }

    if (this.isEditMode && this.selectedUtilisateur?.id) {
      //  MODE ÉDITION
      this.utilisateurService.updateUtilisateur(this.selectedUtilisateur.id, this.formData);
      this.utilisateurs = this.utilisateurs.map(u =>
        u.id === this.selectedUtilisateur?.id ? { ...this.formData, id: u.id } : u
      );
      alert(' Utilisateur modifié avec succès!');
    } else {
      // ➕ MODE CRÉATION
      const newId = Math.max(...this.utilisateurs.map(u => u.id || 0), 0) + 1;
      const newUser: Utilisateur = { ...this.formData, id: newId };
      this.utilisateurService.createUtilisateur(newUser);
      this.utilisateurs.push(newUser);
      alert(' Utilisateur créé avec succès!');
    }

    this.closeModal();
  }

  /**
   * Supprime un utilisateur de la liste
   * Confirmation requise via modale
   */
  deleteUtilisateur() {
    if (this.selectedUtilisateur?.id) {
      this.utilisateurService.deleteUtilisateur(this.selectedUtilisateur.id);
      this.utilisateurs = this.utilisateurs.filter(u => u.id !== this.selectedUtilisateur?.id);
      alert(' Utilisateur supprimé avec succès!');
      this.closeDeleteModal();
    }
  }

  // ============================================================
  //  STYLE DYNAMIQUE (BADGES)
  // ============================================================
  /**
   * Retourne la couleur du badge en fonction du rôle
   * Admin = Rouge, Modérateur = Orange, Utilisateur = Bleu
   */
  getRoleBadgeColor(role: string): 'success' | 'warning' | 'error' | 'info' {
    switch(role) {
      case 'admin':
        return 'error';      // Rouge
      case 'chef de service':
        return 'warning';    // Orange
      case 'user':
        return 'info';       // Bleu
      default:
        return 'info';
    }
  }

  /**
   * Retourne la couleur du badge en fonction du statut
   * Actif = Vert, Inactif = Rouge
   */
  getStatutBadgeColor(statut: string): 'success' | 'warning' | 'error' | 'info' {
    return statut === 'actif' ? 'success' : 'error';
  }

  // ============================================================
  // 🔧 UTILITAIRES
  // ============================================================
  /**
   * Réinitialise le formulaire à ses valeurs par défaut
   */
  private resetForm() {
    this.formData = {
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      role: 'user',
      statut: 'actif'
    };
    this.errors = {};
  }
}
