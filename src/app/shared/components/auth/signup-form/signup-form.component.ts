import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { LabelComponent } from '../../form/label/label.component';
import { CheckboxComponent } from '../../form/input/checkbox.component';
import { InputFieldComponent } from '../../form/input/input-field.component';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../../ui/button/button.component';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService, RegisterRequest } from '../../../services/auth.service';

@Component({
  selector: 'app-signup-form',
  imports: [
    CommonModule,
    LabelComponent,
    CheckboxComponent,
    InputFieldComponent,
    RouterModule,
    FormsModule,
    ButtonComponent,
  ],
  templateUrl: './signup-form.component.html',
  styles: ``
})
export class SignupFormComponent implements OnInit, OnDestroy {

  showPassword = false;
  isChecked = false;

  // Form inputs
  fname = '';
  lname = '';
  username = '';
  email = '';
  telephone = '';
  password = '';
  confirmPassword = '';

  // State management
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.authService.loading$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(isLoading => {
      this.isLoading = isLoading;
    });

    this.authService.error$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(error => {
      this.errorMessage = error;
      this.successMessage = null;
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  onSignUp() {
    // Valider les champs requis
    if (!this.fname || !this.lname || !this.username || !this.email || !this.password || !this.confirmPassword) {
      this.errorMessage = 'Veuillez remplir tous les champs obligatoires';
      return;
    }

    // Valider le format email
    if (!this.isValidEmail(this.email)) {
      this.errorMessage = 'Veuillez entrer un email valide';
      return;
    }

    // Vérifier que les mots de passe correspondent
    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Les mots de passe ne correspondent pas';
      return;
    }

    // Vérifier la longueur du mot de passe
    if (this.password.length < 8) {
      this.errorMessage = 'Le mot de passe doit contenir au moins 8 caractères';
      return;
    }

    // Créer la requête d'inscription
    const registerData: RegisterRequest = {
      username: this.username,
      email: this.email,
      first_name: this.fname,
      last_name: this.lname,
      password: this.password,
      telephone: this.telephone || undefined
    };

    // Appeler le service d'authentification
    this.authService.register(registerData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (user) => {
        this.successMessage = 'Compte créé avec succès! Vous pouvez maintenant vous connecter.';
        
        // Réinitialiser le formulaire
        this.fname = '';
        this.lname = '';
        this.username = '';
        this.email = '';
        this.telephone = '';
        this.password = '';
        this.confirmPassword = '';
        this.isChecked = false;

        // Rediriger vers la page de connexion après 2 secondes
        setTimeout(() => {
          this.router.navigate(['/signin']);
        }, 2000);
      },
      error: (error) => {
        console.error('Erreur d\'inscription:', error);
      }
    });
  }

  /**
   * Valider le format d'un email
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Effacer le message d'erreur
   */
  clearError() {
    this.errorMessage = null;
    this.authService.clearError();
  }
}
