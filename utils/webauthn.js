import { Platform } from 'react-native';
import { API_URL } from '../api';

export function base64UrlToUint8Array(base64url) {
  if (!base64url) return new Uint8Array(0);
  const padding = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export function arrayBufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function soportaWebAuthn() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const esContextoSeguro =
    window.isSecureContext ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  return Boolean(
    esContextoSeguro &&
      window.PublicKeyCredential &&
      navigator.credentials &&
      typeof navigator.credentials.create === 'function' &&
      typeof navigator.credentials.get === 'function'
  );
}

export async function soportaPlatformAuthenticator() {
  if (!soportaWebAuthn()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export async function registrarPasskeyWeb(authToken) {
  if (!soportaWebAuthn()) {
    throw new Error('Tu navegador o contexto actual no soporta WebAuthn/Passkeys');
  }

  const optRes = await fetch(`${API_URL}/auth/webauthn/register/options`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  });
  const options = await optRes.json();
  if (!optRes.ok) {
    throw new Error(options.error || 'No se pudieron obtener opciones de registro');
  }

  const publicKey = {
    ...options,
    challenge: base64UrlToUint8Array(options.challenge),
    user: {
      ...options.user,
      id: base64UrlToUint8Array(options.user.id),
    },
    excludeCredentials: Array.isArray(options.excludeCredentials)
      ? options.excludeCredentials.map((cred) => ({
          ...cred,
          id: base64UrlToUint8Array(cred.id),
        }))
      : [],
  };

  const credential = await navigator.credentials.create({ publicKey });
  if (!credential) {
    throw new Error('No se creó ninguna credencial biométrica');
  }

  const payload = {
    id: credential.id,
    rawId: arrayBufferToBase64Url(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment || undefined,
    clientExtensionResults: credential.getClientExtensionResults
      ? credential.getClientExtensionResults()
      : {},
    response: {
      attestationObject: arrayBufferToBase64Url(credential.response.attestationObject),
      clientDataJSON: arrayBufferToBase64Url(credential.response.clientDataJSON),
      transports: credential.response.getTransports
        ? credential.response.getTransports()
        : undefined,
      publicKeyAlgorithm: credential.response.getPublicKeyAlgorithm
        ? credential.response.getPublicKeyAlgorithm()
        : undefined,
    },
  };

  const verifyRes = await fetch(`${API_URL}/auth/webauthn/register/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ response: payload }),
  });

  const verifyData = await verifyRes.json();
  if (!verifyRes.ok) {
    throw new Error(verifyData.error || 'Error verificando la passkey');
  }

  return verifyData;
}

export async function autenticarConPasskeyWeb(usuario) {
  if (!soportaWebAuthn()) {
    throw new Error('Tu navegador o contexto actual no soporta WebAuthn/Passkeys');
  }

  const optRes = await fetch(`${API_URL}/auth/webauthn/login/options`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario: usuario || undefined }),
  });
  const options = await optRes.json();
  if (!optRes.ok) {
    throw new Error(options.error || 'No se pudieron obtener opciones biométricas');
  }

  const publicKey = {
    ...options,
    challenge: base64UrlToUint8Array(options.challenge),
    allowCredentials: Array.isArray(options.allowCredentials)
      ? options.allowCredentials.map((cred) => ({
          ...cred,
          id: base64UrlToUint8Array(cred.id),
        }))
      : undefined,
  };

  const assertion = await navigator.credentials.get({ publicKey });
  if (!assertion) {
    throw new Error('No se seleccionó ninguna passkey');
  }

  const payload = {
    id: assertion.id,
    rawId: arrayBufferToBase64Url(assertion.rawId),
    type: assertion.type,
    authenticatorAttachment: assertion.authenticatorAttachment || undefined,
    clientExtensionResults: assertion.getClientExtensionResults
      ? assertion.getClientExtensionResults()
      : {},
    response: {
      authenticatorData: arrayBufferToBase64Url(assertion.response.authenticatorData),
      clientDataJSON: arrayBufferToBase64Url(assertion.response.clientDataJSON),
      signature: arrayBufferToBase64Url(assertion.response.signature),
      userHandle: assertion.response.userHandle
        ? arrayBufferToBase64Url(assertion.response.userHandle)
        : undefined,
    },
  };

  const verifyRes = await fetch(`${API_URL}/auth/webauthn/login/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ response: payload }),
  });

  const verifyData = await verifyRes.json();
  if (!verifyRes.ok) {
    throw new Error(verifyData.error || 'Autenticación biométrica rechazada');
  }

  return verifyData;
}
