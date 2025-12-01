import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { LabelComponent } from '../../../shared/components/form/label/label.component';
import { InputFieldComponent } from '../../../shared/components/form/input/input-field.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { AuthPageLayoutComponent } from '../../../shared/layout/auth-page-layout/auth-page-layout.component';
import { AuthService } from '../../../shared/services/auth.service';

@Component({
  selector: 'app-reset-password',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    LabelComponent,
    InputFieldComponent,
    ButtonComponent,
    AuthPageLayoutComponent,
  ],
  templateUrl: './reset-password.component.html',
  styles: ``
})
export class ResetPasswordComponent implements OnInit, OnDestroy {

  // States
  step: 'request' | 'confirm' = 'request'; // request email or confirm new password
  
  // Request step
  email = '';
  
  // Confirm step
  uid = '';
  token = '';
  password = '';
  confirmPassword = '';
  showPassword = false;
  
  // UI states
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  
  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    // Check if we have reset token in URL
    this.checkResetLink();
    
    this.authService.loading$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(isLoading => {
      this.isLoading = isLoading;
    });

    this.authService.error$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(error => {
      this.errorMessage = error;
      if (error) {
        this.successMessage = null;
      }
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Vérifier si nous avons un lien reset dans l'URL
   */
  private checkResetLink() {
    this.route.queryParams.pipe(
      takeUntil(this.destroy$)
    ).subscribe(params => {
      if (params['uid'] && params['token']) {
        this.uid = params['uid'];
        this.token = params['token'];
        this.step = 'confirm';
      }
    });
  }

  /**
   * Basculer la visibilité du mot de passe
   */
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  /**
   * ÉTAPE 1: Demander la réinitialisation du mot de passe
   */
  onRequestReset() {
    // Valider le email
    if (!this.email) {
      this.errorMessage = 'Veuillez entrer votre adresse email';
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.errorMessage = 'Veuillez entrer une adresse email valide';
      return;
    }

    // Appeler le service
    this.authService.requestPasswordReset(this.email).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response) => {
        this.successMessage = 'Un email de réinitialisation a été envoyé à votre adresse. Veuillez consulter votre boîte mail.';
        this.email = '';
        
        // Rediriger vers login après 3 secondes
        setTimeout(() => {
          this.router.navigate(['/signin']);
        }, 3000);
      },
      error: (error) => {
        console.error('Erreur lors de la demande de réinitialisation:', error);
      }
    });
  }

  /**
   * ÉTAPE 2: Confirmer la réinitialisation du mot de passe
   */
  onConfirmReset() {
    // Valider les champs
    if (!this.password || !this.confirmPassword) {
      this.errorMessage = 'Veuillez remplir tous les champs';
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

    // Appeler le service
    this.authService.confirmPasswordReset({
      uid: this.uid,
      token: this.token,
      new_password: this.password,
      re_new_password: this.confirmPassword
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => {
        this.successMessage = 'Votre mot de passe a été réinitialisé avec succès! Redirection vers la connexion...';
        this.password = '';
        this.confirmPassword = '';
        
        setTimeout(() => {
          this.router.navigate(['/signin']);
        }, 2000);
      },
      error: (error) => {
        console.error('Erreur lors de la confirmation de réinitialisation:', error);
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
   * Effacer les messages d'erreur
   */
  clearError() {
    this.errorMessage = null;
    this.authService.clearError();
  }

  /**
   * Revenir à l'étape de demande
   */
  backToRequest() {
    this.step = 'request';
    this.clearError();
  }
}

  ngOnInit() {
    this.authService.loading$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(isLoading => {
      this.isLoading = isLoading;
    });

    this.authService.error$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(error => {
      if (error) {
        this.errorMessage = error;
        this.successMessage = null;
      }
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onRequestReset() {
    // Valider le champ email
    if (!this.email) {
      this.errorMessage = 'Veuillez entrer votre email';
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.errorMessage = 'Veuillez entrer un email valide';
      return;
    }

    // Appeler le service
    this.authService.requestPasswordReset(this.email).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response) => {
        this.successMessage = 'Un lien de réinitialisation a été envoyé à votre email. Veuillez vérifier votre boîte de réception.';
        this.errorMessage = null;
        this.resetSent = true;
        this.email = '';

        // Rediriger après 3 secondes
        setTimeout(() => {
          this.router.navigate(['/signin']);
        }, 3000);
      },
      error: (error) => {
        console.error('Erreur lors de la demande de réinitialisation:', error);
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
