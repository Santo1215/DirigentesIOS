import React, { useState, useContext, useEffect } from 'react';
import { UserContext } from '../context/UserContext';
import { API_URL } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import {
  StyleSheet, Text, View, TextInput,
  TouchableOpacity, Image, Dimensions,
  KeyboardAvoidingView, Platform, ScrollView, Modal, ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import {
  soportaWebAuthn,
  soportaPlatformAuthenticator,
  registrarPasskeyWeb,
  autenticarConPasskeyWeb,
} from '../utils/webauthn';

// Llave pública VAPID (segura de exponer en el cliente, es la mitad "pública" del par)
const VAPID_PUBLIC_KEY = 'BBCbXwhvuOh9cpxMTD5ziRvW1uykMUCVGrmLK_Tnf4MkjkkkTVtc2kUtaeWDJN_TUtPw4A5HUck6Wogq9EvFZAI';

const SECURE_KEY_BIOMETRIC_TOKEN = 'biometric_token';
const SECURE_KEY_BIOMETRIC_USER = 'biometric_usuario';
const WEB_KEY_WEBAUTHN_ENABLED = 'webauthn_enabled';
const WEB_KEY_WEBAUTHN_USER = 'webauthn_usuario';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/* Registrar suscripción de notificaciones push del navegador (versión web) */
const registrarPushTokenWeb = async (authToken) => {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return;
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.log('⚠️ Este navegador no soporta notificaciones push');
    return;
  }

  try {
    const permiso = await Notification.requestPermission();
    if (permiso !== 'granted') return;

    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }

    await fetch(`${API_URL}/push-token/web`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ subscription }),
    });
    console.log('✅ Suscripción web registrada');
  } catch (err) {
    console.log('⚠️ No se pudo registrar la suscripción web:', err.message);
  }
};

const { width } = Dimensions.get('window');

function LoginContent({ navigation }) {
  const insets = useSafeAreaInsets();
  const { setUser } = useContext(UserContext);

  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Estado de biometría (sin disparo automático al cargar)
  const [biometriaDisponible, setBiometriaDisponible] = useState(false);
  const [tieneCredsBiometricas, setTieneCredsBiometricas] = useState(false);
  const [usuarioBiometrico, setUsuarioBiometrico] = useState('');

  // Modal no invasivo para ofrecer activación después de login exitoso
  const [modalActivarVisible, setModalActivarVisible] = useState(false);
  const [activandoBiometria, setActivandoBiometria] = useState(false);
  const [sesionPendiente, setSesionPendiente] = useState(null);

  useEffect(() => {
    verificarDisponibilidadBiometria();
  }, []);

  const verificarDisponibilidadBiometria = async () => {
    try {
      if (Platform.OS === 'web') {
        if (!soportaWebAuthn()) return;
        const disponible = await soportaPlatformAuthenticator();
        if (!disponible) return;

        setBiometriaDisponible(true);
        if (typeof window !== 'undefined' && window.localStorage) {
          const webEnabled = window.localStorage.getItem(WEB_KEY_WEBAUTHN_ENABLED) === 'true';
          const webUser = window.localStorage.getItem(WEB_KEY_WEBAUTHN_USER) || '';
          setTieneCredsBiometricas(webEnabled);
          setUsuarioBiometrico(webUser);
        }
        return;
      }

      // Seguridad: eliminar cualquier contraseña heredada en texto plano
      await SecureStore.deleteItemAsync('contrasena').catch(() => {});

      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!compatible || !enrolled) return;

      setBiometriaDisponible(true);
      const tokenBiometrico = await SecureStore.getItemAsync(SECURE_KEY_BIOMETRIC_TOKEN);
      const userBiometrico = (await SecureStore.getItemAsync(SECURE_KEY_BIOMETRIC_USER)) || '';
      if (tokenBiometrico) {
        setTieneCredsBiometricas(true);
        setUsuarioBiometrico(userBiometrico);
      }
    } catch (err) {
      console.log('Error verificando biometría:', err.message);
    }
  };

  const completarSesion = async (data) => {
    await AsyncStorage.setItem('token', data.token);
    setUser({ dirigente: data.dirigente });
    registrarPushTokenWeb(data.token);
  };

  const loginConBiometria = async () => {
    setErrorMsg('');
    if (cargando) return;

    if (Platform.OS === 'web') {
      try {
        setCargando(true);
        const userHint =
          usuario.trim() ||
          (typeof window !== 'undefined' && window.localStorage
            ? window.localStorage.getItem(WEB_KEY_WEBAUTHN_USER) || ''
            : '');
        const data = await autenticarConPasskeyWeb(userHint);
        await completarSesion(data);
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(WEB_KEY_WEBAUTHN_ENABLED, 'true');
          if (data.dirigente?.usuario) {
            window.localStorage.setItem(WEB_KEY_WEBAUTHN_USER, data.dirigente.usuario);
          }
        }
        navigation.replace('Home');
      } catch (err) {
        if (err?.name === 'AbortError' || err?.name === 'NotAllowedError') {
          setErrorMsg('Verificación biométrica cancelada. Puedes ingresar con tu usuario y contraseña.');
        } else {
          setErrorMsg(err.message || 'No se pudo iniciar sesión con Passkey');
        }
      } finally {
        setCargando(false);
      }
      return;
    }

    // Flujo móvil seguro con expo-local-authentication + token revocable en SecureStore
    try {
      const tokenBiometrico = await SecureStore.getItemAsync(SECURE_KEY_BIOMETRIC_TOKEN);
      if (!tokenBiometrico) {
        setTieneCredsBiometricas(false);
        setErrorMsg('Activa primero el acceso biométrico ingresando con tu contraseña.');
        return;
      }

      const authResult = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Ingresa con tu huella o Face ID',
        fallbackLabel: 'Usar contraseña',
        cancelLabel: 'Cancelar',
      });

      if (!authResult.success) {
        return;
      }

      setCargando(true);
      const res = await fetch(`${API_URL}/auth/biometric/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ biometricToken: tokenBiometrico }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          await SecureStore.deleteItemAsync(SECURE_KEY_BIOMETRIC_TOKEN).catch(() => {});
          await SecureStore.deleteItemAsync(SECURE_KEY_BIOMETRIC_USER).catch(() => {});
          setTieneCredsBiometricas(false);
          setUsuarioBiometrico('');
        }
        setErrorMsg(data.error || 'No se pudo validar tu sesión biométrica');
        return;
      }

      if (data.biometricToken) {
        await SecureStore.setItemAsync(SECURE_KEY_BIOMETRIC_TOKEN, data.biometricToken);
      }
      await completarSesion(data);
      navigation.replace('Home');
    } catch (err) {
      setErrorMsg('Error de conexión al validar biometría');
    } finally {
      setCargando(false);
    }
  };

  const activarBiometriaDesdeModal = async () => {
    if (!sesionPendiente?.token) {
      setModalActivarVisible(false);
      navigation.replace('Home');
      return;
    }

    setActivandoBiometria(true);
    try {
      if (Platform.OS === 'web') {
        await registrarPasskeyWeb(sesionPendiente.token);
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(WEB_KEY_WEBAUTHN_ENABLED, 'true');
          window.localStorage.setItem(
            WEB_KEY_WEBAUTHN_USER,
            sesionPendiente.usuario || sesionPendiente.dirigente?.usuario || ''
          );
        }
        setTieneCredsBiometricas(true);
      } else {
        const confirmLocal = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Confirma tu huella o Face ID para activarlo',
          cancelLabel: 'Cancelar',
        });

        if (!confirmLocal.success) {
          setActivandoBiometria(false);
          return;
        }

        const res = await fetch(`${API_URL}/auth/biometric/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sesionPendiente.token}`,
          },
          body: JSON.stringify({ deviceName: Platform.OS }),
        });

        const data = await res.json();
        if (res.ok && data.biometricToken) {
          await SecureStore.setItemAsync(SECURE_KEY_BIOMETRIC_TOKEN, data.biometricToken);
          await SecureStore.setItemAsync(
            SECURE_KEY_BIOMETRIC_USER,
            sesionPendiente.usuario || ''
          );
          await SecureStore.deleteItemAsync('contrasena').catch(() => {});
          setTieneCredsBiometricas(true);
        }
      }
      setModalActivarVisible(false);
      navigation.replace('Home');
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo activar la biometría. Puedes activarla luego en Menú.');
      setModalActivarVisible(false);
      navigation.replace('Home');
    } finally {
      setActivandoBiometria(false);
    }
  };

  const omitirActivarBiometria = () => {
    setModalActivarVisible(false);
    navigation.replace('Home');
  };

  const handleLogin = async () => {
    setErrorMsg('');
    if (!usuario || !contrasena) {
      setErrorMsg('Completa todos los campos');
      return;
    }

    try {
      setCargando(true);
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuario: usuario.trim(),
          contrasena: contrasena.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || data.message || 'Error al iniciar sesión');
        return;
      }

      await completarSesion(data);

      // Preguntar activación de forma explícita y no invasiva si el dispositivo lo soporta y aún no está activo
      let debeOfrecerActivar = false;
      if (Platform.OS === 'web') {
        if (soportaWebAuthn() && (await soportaPlatformAuthenticator())) {
          const yaWeb =
            typeof window !== 'undefined' &&
            window.localStorage &&
            window.localStorage.getItem(WEB_KEY_WEBAUTHN_ENABLED) === 'true';
          if (!yaWeb) {
            debeOfrecerActivar = true;
          }
        }
      } else {
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        const yaToken = await SecureStore.getItemAsync(SECURE_KEY_BIOMETRIC_TOKEN);
        if (compatible && enrolled && !yaToken) {
          debeOfrecerActivar = true;
        }
      }

      if (debeOfrecerActivar) {
        setSesionPendiente({
          token: data.token,
          dirigente: data.dirigente,
          usuario: usuario.trim(),
        });
        setModalActivarVisible(true);
        return;
      }

      navigation.replace('Home');
    } catch (error) {
      setErrorMsg('Error de conexión');
    } finally {
      setCargando(false);
    }
  };

  const mostrarBotonBiometria =
    biometriaDisponible && (tieneCredsBiometricas || Platform.OS === 'web');

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Fondo */}
      <View style={StyleSheet.absoluteFill}>
        <Image
          source={require('../assets/fondo.jpg')}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
        <View style={styles.overlay} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }
        ]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoContainer}>
          <Image
            source={require('../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={{ flex: 1 }} />

        <Svg
          width={width}
          height={80}
          viewBox="0 0 800 200"
          preserveAspectRatio="none"
          style={{ display: 'block' }}
        >
          <Path
            d="M 0,200 L 0,-10 C 200,0 200,160 400,160 C 600,160 600,40 800,100 L 800,200 Z"
            fill="#212121"
            fillOpacity={0.85}
          />
        </Svg>

        <View style={styles.form}>
          <Text style={styles.title}>Bienvenido</Text>

          <TextInput
            placeholder="Usuario"
            placeholderTextColor="#aaa"
            style={styles.input}
            value={usuario}
            onChangeText={setUsuario}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />

          <View style={styles.passwordRow}>
            <TextInput
              placeholder="Contraseña"
              placeholderTextColor="#aaa"
              secureTextEntry={!mostrarContrasena}
              style={styles.passwordInput}
              value={contrasena}
              onChangeText={setContrasena}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity
              onPress={() => setMostrarContrasena(v => !v)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={mostrarContrasena ? 'eye-off' : 'eye'}
                size={22}
                color="#aaa"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.button, cargando && { opacity: 0.6 }]}
            onPress={handleLogin}
            disabled={cargando}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>
              {cargando ? 'Ingresando...' : 'Ingresar'}
            </Text>
          </TouchableOpacity>

          {/* Mensaje de error inline */}
          {errorMsg ? (
            <Text style={styles.errorText}>{errorMsg}</Text>
          ) : null}

          {/* Botón biometría bajo control explícito del usuario */}
          {mostrarBotonBiometria && (
            <TouchableOpacity
              style={[styles.biometriaBtn, cargando && { opacity: 0.6 }]}
              onPress={loginConBiometria}
              disabled={cargando}
              activeOpacity={0.75}
            >
              <Ionicons
                name={Platform.OS === 'ios' ? 'scan' : 'finger-print'}
                size={28}
                color="#F5A300"
              />
              <Text style={styles.biometriaText}>
                {Platform.OS === 'web'
                  ? tieneCredsBiometricas && usuarioBiometrico
                    ? `Ingresar con biometría (${usuarioBiometrico})`
                    : 'Ingresar con Passkey / Biometría'
                  : usuarioBiometrico
                    ? `Ingresar con biometría (${usuarioBiometrico})`
                    : 'Ingresar con biometría'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Modal para activar biometría / passkey de manera opcional */}
      <Modal
        visible={modalActivarVisible}
        transparent
        animationType="fade"
        onRequestClose={omitirActivarBiometria}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalIconCircle}>
              <Ionicons
                name={Platform.OS === 'ios' || Platform.OS === 'web' ? 'scan' : 'finger-print'}
                size={34}
                color="#F5A300"
              />
            </View>
            <Text style={styles.modalTitle}>¿Activar acceso biométrico?</Text>
            <Text style={styles.modalDesc}>
              {Platform.OS === 'web'
                ? 'Usa Face ID, Touch ID o tu huella mediante Passkey segura la próxima vez, sin guardar tu contraseña.'
                : 'Usa tu huella o Face ID para iniciar sesión con un token seguro, sin guardar tu contraseña.'}
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={omitirActivarBiometria}
                disabled={activandoBiometria}
              >
                <Text style={styles.modalCancelText}>Ahora no</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={activarBiometriaDesdeModal}
                disabled={activandoBiometria}
              >
                {activandoBiometria ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Text style={styles.modalConfirmText}>Sí, activar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

export default function Login({ navigation }) {
  return (
    <SafeAreaProvider>
      <LoginContent navigation={navigation} />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    width: '100%',
    height: '110%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  scroll: {
    flexGrow: 1,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    width: width * 0.45,
    height: width * 0.45,
    maxWidth: 200,
    maxHeight: 200,
  },
  form: {
    backgroundColor: 'rgba(33,33,33,0.85)',
    paddingHorizontal: width * 0.07,
    paddingTop: 28,
    paddingBottom: 36,
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    color: '#fff',
    fontSize: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    paddingHorizontal: 18,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 14,
    color: '#fff',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#F5A300',
    paddingVertical: 15,
    borderRadius: 50,
    alignItems: 'center',
  },
  buttonText: {
    color: '#000',
    fontSize: 17,
    fontWeight: '700',
  },
  biometriaBtn: {
    marginTop: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(245, 163, 0, 0.45)',
    backgroundColor: 'rgba(245, 163, 0, 0.08)',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  biometriaText: {
    color: '#F5A300',
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  modalIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(245, 163, 0, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalDesc: {
    color: '#CBD5E1',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#E2E8F0',
    fontWeight: '600',
    fontSize: 14,
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F5A300',
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 14,
  },
});
