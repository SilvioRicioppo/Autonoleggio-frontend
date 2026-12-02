import { Component, effect, inject, signal, untracked } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UtentiService } from '../../core/api/utenti.service';
import { ProfileService } from '../../core/state/profile.service';
import { ToastService } from '../../core/ui/toast.service';
import { todayIso } from '../../core/dates';
import { LoaderComponent } from '../../shared/loader.component';
import { DocumentsSectionComponent } from './document-section.component';

// Gli stessi pattern di UtenteUpdateDTO (backend)
const CF_REGEX = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;
const TEL_REGEX = /^\+?[0-9]{6,15}$/;

/** Accetta il CF anche in minuscolo (lo mandiamo al server in maiuscolo). */
const codiceFiscaleValidator = (c: AbstractControl): ValidationErrors | null => {
  const v = String(c.value ?? '').trim();
  return !v || CF_REGEX.test(v.toUpperCase()) ? null : { cf: true };
};

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, RouterLink, LoaderComponent, DocumentsSectionComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly utentiApi = inject(UtentiService);
  private readonly toast = inject(ToastService);
  protected readonly state = inject(ProfileService);

  protected readonly today = todayIso();
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    telefono: ['', Validators.pattern(TEL_REGEX)],
    codiceFiscale: ['', codiceFiscaleValidator],
    dataNascita: [''],
  });

  constructor() {
    effect(() => {
      const p = this.state.profile();
      if (!p) return;
      untracked(() => {
        this.form.reset({
          telefono: p.telefono ?? '',
          codiceFiscale: p.codiceFiscale ?? '',
          dataNascita: p.dataNascita ?? '',
        });
        // CF e data di nascita, una volta impostati, non sono più modificabili (regola del backend)
        if (p.codiceFiscale) this.form.controls.codiceFiscale.disable();
        else this.form.controls.codiceFiscale.enable();
        if (p.dataNascita) this.form.controls.dataNascita.disable();
        else this.form.controls.dataNascita.enable();
      });
    });
  }

  protected save() {
    const p = this.state.profile();
    if (!p) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.utentiApi
      .updateMe({
        telefono: v.telefono.trim() || null,
        // Inviamo CF e data solo se non erano ancora impostati; null = "non modificare"
        codiceFiscale: !p.codiceFiscale && v.codiceFiscale.trim() ? v.codiceFiscale.trim().toUpperCase() : null,
        dataNascita: !p.dataNascita && v.dataNascita ? v.dataNascita : null,
      })
      .subscribe({
        next: (updated) => {
          this.state.setProfile(updated);
          this.saving.set(false);
          this.toast.success('Profilo aggiornato');
        },
        error: () => this.saving.set(false),
      });
  }
}
