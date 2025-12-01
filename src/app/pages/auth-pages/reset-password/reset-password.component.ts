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
  step: 'request' | 'confirm' = 'request';
  
  // Request step
  email = '';
  resetSent = false;
  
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

  ngOnInit(): void {
    // Check if we have reset token in URL
    this.route.queryParams.pipe(
      takeUntil(this.destroy$)
    ).subscribe(params => {
      if (params['uid'] && params['token']) {
        this.uid = params['uid'];
        this.token = params['token'];
        this.step = 'confirm';
      }
    });
    
    this.authService.loading$.pipe(
      takeUntil(this.destroy$)
    ).subscribe((isLoading: boolean) => {
      this.isLoading = isLoading;
    });

    this.authService.error$.pipe(
      takeUntil(this.destroy$)
    ).subscribe((error: string | null) => {
      this.errorMessage = error;
      if (error) {
        this.successMessage = null;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Basculer la visibilité du mot de passe
   */
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * ÉTAPE 1: Demander la réinitialisation du mot de passe
   */
  onRequestReset(): void {
    if (!this.email) {
      this.errorMessage = 'Veuillez entrer votre email';
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.errorMessage = 'Veuillez entrer un email valide';
      return;
    }

    this.authService.requestPasswordReset(this.email).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        this.successMessage = 'Un lien de réinitialisation a été envoyé à votre email. Vérifiez votre boîte de réception.';
        this.errorMessage = null;
        this.resetSent = true;
        this.email = '';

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
  onConfirmReset(): void {
    if (!this.password || !this.confirmPassword) {
      this.errorMessage = 'Veuillez remplir tous les champs';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Les mots de passe ne correspondent pas';
      return;
    }

    if (this.password.length < 8) {
      this.errorMessage = 'Le mot de passe doit contenir au moins 8 caractères';
      return;
    }

    this.authService.confirmPasswordReset({
      uid: this.uid,
      token: this.token,
      new_password: this.password,
      re_new_password: this.confirmPassword
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        this.successMessage = 'Mot de passe réinitialisé avec succès! Redirection vers la connexion...';
        this.password = '';
        this.confirmPassword = '';
        
        setTimeout(() => {
          this.router.navigate(['/signin']);
        }, 2000);
      },
      error: (error) => {
        console.error('Erreur lors de la confirmation:', error);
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
   * Effacer les messages
   */
  clearError(): void {
    this.errorMessage = null;
    this.authService.clearError();
  }

  /**
   * Revenir à l'étape de demande
   */
  backToRequest(): void {
    this.step = 'request';
    this.clearError();
  }
}
