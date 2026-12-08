import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPUS_EMAIL_DOMAINS,
  ENFORCE_CAMPUS_EMAIL,
  GOOGLE_SIGN_IN_ENABLED,
  canAcceptGoogleAccount,
  extractEmailDomain,
  getEnabledAuthMethods,
  isAuthMethodEnabled,
  isCampusEmail,
  translateAuthError,
} from '../lib/auth/auth.config.ts';
import {
  getGoogleSignInEnvironmentBlock,
  isRunningInExpoGo,
} from '../lib/auth/auth.environment.ts';

describe('Gerbang Google Sign-In', () => {
  it('flag Google mengikuti EXPO_PUBLIC_GOOGLE_SIGN_IN_ENABLED', () => {
    // Nilai flag bergantung pada .env; yang diuji adalah konsistensi
    // antara konstanta dan helper yang memakainya.
    assert.equal(typeof GOOGLE_SIGN_IN_ENABLED, 'boolean');
    assert.equal(isAuthMethodEnabled('google'), GOOGLE_SIGN_IN_ENABLED);
  });

  it('email + kata sandi selalu aktif', () => {
    assert.equal(isAuthMethodEnabled('password'), true);
    assert.ok(getEnabledAuthMethods().includes('password'));
  });

  it('verifikasi domain kampus aktif secara default', () => {
    assert.equal(ENFORCE_CAMPUS_EMAIL, true);
  });

  it('menolak akun saat gerbang dimatikan', () => {
    const result = canAcceptGoogleAccount('mahasiswa@webmail.umm.ac.id', {
      enabled: false,
    });
    assert.deepEqual(result, { allowed: false, reason: 'disabled' });
  });

  it('menerima email kampus ketika gerbang dinyalakan', () => {
    const result = canAcceptGoogleAccount('mahasiswa@webmail.umm.ac.id', {
      enabled: true,
    });
    assert.deepEqual(result, { allowed: true });
  });

  it('menolak email non-kampus ketika gerbang dinyalakan', () => {
    const result = canAcceptGoogleAccount('someone@gmail.com', { enabled: true });
    assert.deepEqual(result, { allowed: false, reason: 'domain' });
  });

  it('menolak email kosong ketika verifikasi domain diwajibkan', () => {
    const result = canAcceptGoogleAccount(null, { enabled: true });
    assert.deepEqual(result, { allowed: false, reason: 'domain' });
  });

  it('boleh melewati verifikasi domain bila dimatikan eksplisit', () => {
    const result = canAcceptGoogleAccount('someone@gmail.com', {
      enabled: true,
      enforceCampus: false,
    });
    assert.deepEqual(result, { allowed: true });
  });
});

describe('Ekstraksi & Validasi Domain Email', () => {
  it('mengambil domain huruf kecil dari email', () => {
    assert.equal(extractEmailDomain('  Nama@Webmail.UMM.AC.ID '), 'webmail.umm.ac.id');
  });

  it('mengembalikan null untuk email tanpa domain valid', () => {
    assert.equal(extractEmailDomain('bukan-email'), null);
    assert.equal(extractEmailDomain('@umm.ac.id'), null);
    assert.equal(extractEmailDomain('nama@localhost'), null);
    assert.equal(extractEmailDomain('nama@'), null);
  });

  it('mengenali seluruh domain kampus terdaftar', () => {
    for (const domain of CAMPUS_EMAIL_DOMAINS) {
      assert.equal(isCampusEmail(`civitas@${domain}`), true, domain);
    }
  });

  it('menolak domain yang hanya menyerupai domain kampus', () => {
    assert.equal(isCampusEmail('a@umm.ac.id.evil.com'), false);
    assert.equal(isCampusEmail('a@notumm.ac.id'), false);
    assert.equal(isCampusEmail('a@gmail.com'), false);
    assert.equal(isCampusEmail('a@student.umm.ac.id.evil.io'), false);
  });
});

describe('Terjemahan Pesan Error Supabase', () => {
  it('menerjemahkan kredensial salah', () => {
    assert.match(
      translateAuthError('Invalid login credentials'),
      /Email atau kata sandi salah/
    );
  });

  it('menerjemahkan email belum dikonfirmasi', () => {
    assert.match(translateAuthError('Email not confirmed'), /belum dikonfirmasi/);
  });

  it('menerjemahkan email sudah terdaftar', () => {
    assert.match(
      translateAuthError('User already registered'),
      /sudah terdaftar/
    );
  });

  it('menerjemahkan provider yang belum aktif', () => {
    assert.match(
      translateAuthError('Unsupported provider: provider is not enabled'),
      /belum diaktifkan/
    );
  });

  it('mengembalikan pesan asli bila tidak dikenali', () => {
    assert.equal(translateAuthError('Some unknown error'), 'Some unknown error');
  });

  it('memberi pesan umum untuk error kosong', () => {
    assert.match(translateAuthError(null), /Terjadi kesalahan/);
  });
});

describe('Deteksi lingkungan Google Sign-In', () => {
  it('mengenali Expo Go dari appOwnership', () => {
    assert.equal(isRunningInExpoGo('expo'), true);
    assert.equal(isRunningInExpoGo('guest'), true);
  });

  it('build standalone dan development build bukan Expo Go', () => {
    assert.equal(isRunningInExpoGo('standalone'), false);
    assert.equal(isRunningInExpoGo(null), false);
    assert.equal(isRunningInExpoGo(undefined), false);
  });

  it('memblokir Google Sign-In di Expo Go dengan pesan jelas', () => {
    const block = getGoogleSignInEnvironmentBlock('expo');
    assert.ok(block);
    assert.match(block, /development build/);
    assert.match(block, /mamori:\/\/auth\/callback/);
  });

  it('tidak memblokir di development build', () => {
    assert.equal(getGoogleSignInEnvironmentBlock(null), null);
    assert.equal(getGoogleSignInEnvironmentBlock('standalone'), null);
  });
});
