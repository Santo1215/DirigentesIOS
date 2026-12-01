import { useContext, useState , useEffect} from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, TouchableWithoutFeedback, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BottomNav from '../components/navbar';
import { UserContext } from '../context/UserContext';
import SectionTitle from '../components/TituloSeccion';
import WaveBackground from '../components/WaveBackground';
import { API_URL } from '../api';
import { CommonActions } from '@react-navigation/native';
import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import {
  soportaWebAuthn,
  soportaPlatformAuthenticator,
  registrarPasskeyWeb,
} from '../utils/webauthn';

const SECURE_KEY_BIOMETRIC_TOKEN = 'biometric_token';
const SECURE_KEY_BIOMETRIC_USER = 'biometric_usuario';
const WEB_KEY_WEBAUTHN_ENABLED = 'webauthn_enabled';
const WEB_KEY_WEBAUTHN_USER = 'webauthn_usuario';


export default function Menu({ navigation }) {
  const { user, setUser } = useContext(UserContext);
  const {rol, comite} = user.dirigente;
  const [modalPassVisible, setModalPassVisible] = useState(false);
  const [contrasenaActual, setContrasenaActual] = useState('');
  const [contrasenaNueva, setContrasenaNueva] = useState('');
  const [contrasenaConfirmar, setContrasenaConfirmar] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [token, setToken] = useState(null);
  const [modalBiometriaVisible, setModalBiometriaVisible] = useState(false);
  const [biometriaSoportada, setBiometriaSoportada] = useState(false);
  const [biometriaActiva, setBiometriaActiva] = useState(false);
  const [procesandoBiometria, setProcesandoBiometria] = useState(false);
  const [msgBiometria, setMsgBiometria] = useState('');

  const esNombrado = rol === 'Nombrado' || rol === 'Coordinación' || rol === 'Asesoría';

  useEffect(() => {
    AsyncStorage.getItem('token').then(setToken);
  }, []);

  const abrirModalBiometria = async () => {
    setMsgBiometria('');
    setModalBiometriaVisible(true);
    try {
      if (Platform.OS === 'web') {
        const soporta = soportaWebAuthn() && (await soportaPlatformAuthenticator());
        setBiometriaSoportada(soporta);
        if (soporta && token) {
          const res = await fetch(`${API_URL}/auth/webauthn/status`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setBiometriaActiva(Boolean(data.enabled));
          }
        }
      } else {
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setBiometriaSoportada(compatible && enrolled);
        const storedToken = await SecureStore.getItemAsync(SECURE_KEY_BIOMETRIC_TOKEN);
        setBiometriaActiva(Boolean(storedToken));
      }
    } catch {
      setBiometriaSoportada(false);
    }
  };

  const activarBiometria = async () => {
    setMsgBiometria('');
    if (!token) return;
    setProcesandoBiometria(true);
    try {
      if (Platform.OS === 'web') {
        await registrarPasskeyWeb(token);
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(WEB_KEY_WEBAUTHN_ENABLED, 'true');
          window.localStorage.setItem(WEB_KEY_WEBAUTHN_USER, user?.dirigente?.usuario || '');
        }
        setBiometriaActiva(true);
        setMsgBiometria('Passkey activada correctamente en este navegador.');
      } else {
        const authResult = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Confirma tu huella o Face ID para activarlo',
          cancelLabel: 'Cancelar',
        });
        if (!authResult.success) {
          setProcesandoBiometria(false);
          return;
        }
        const res = await fetch(`${API_URL}/auth/biometric/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ deviceName: Platform.OS }),
        });
        const data = await res.json();
        if (!res.ok || !data.biometricToken) {
          throw new Error(data.error || 'No se pudo activar la biometría');
        }
        await SecureStore.setItemAsync(SECURE_KEY_BIOMETRIC_TOKEN, data.biometricToken);
        await SecureStore.setItemAsync(SECURE_KEY_BIOMETRIC_USER, user?.dirigente?.usuario || '');
        await SecureStore.deleteItemAsync('contrasena').catch(() => {});
        setBiometriaActiva(true);
        setMsgBiometria('Acceso biométrico activado de forma segura.');
      }
    } catch (err) {
      setMsgBiometria(err.message || 'No se pudo activar la biometría');
    } finally {
      setProcesandoBiometria(false);
    }
  };

  const desactivarBiometria = async () => {
    setMsgBiometria('');
    if (!token) return;
    setProcesandoBiometria(true);
    try {
      if (Platform.OS === 'web') {
        const res = await fetch(`${API_URL}/auth/webauthn/credentials`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('No se pudo desactivar la Passkey');
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(WEB_KEY_WEBAUTHN_ENABLED);
          window.localStorage.removeItem(WEB_KEY_WEBAUTHN_USER);
        }
        setBiometriaActiva(false);
        setMsgBiometria('Passkey eliminada de tu cuenta.');
      } else {
        const bioToken = await SecureStore.getItemAsync(SECURE_KEY_BIOMETRIC_TOKEN);
        await fetch(`${API_URL}/auth/biometric/revoke`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ biometricToken: bioToken }),
        });
        await SecureStore.deleteItemAsync(SECURE_KEY_BIOMETRIC_TOKEN).catch(() => {});
        await SecureStore.deleteItemAsync(SECURE_KEY_BIOMETRIC_USER).catch(() => {});
        await SecureStore.deleteItemAsync('contrasena').catch(() => {});
        setBiometriaActiva(false);
        setMsgBiometria('Acceso biométrico desactivado en este dispositivo.');
      }
    } catch (err) {
      setMsgBiometria(err.message || 'Error al desactivar biometría');
    } finally {
      setProcesandoBiometria(false);
    }
  };

  const actualizarContrasena = async () => {
    setErrorMsg('');
    if (!contrasenaActual || !contrasenaNueva || !contrasenaConfirmar) {
      setErrorMsg('Completa todos los campos');
      return;
    }
    if (!validarContrasena(contrasenaNueva)) {
      setErrorMsg('Debe tener al menos 9 caracteres, una mayúscula, una minúscula y un número');
      return;
    }

    if (contrasenaNueva !== contrasenaConfirmar) {
      setErrorMsg('Las contraseñas no coinciden');
      return;
    }
    try {
      const res = await fetch(
        `${API_URL}/dirigente/${user.dirigente.id_dirigente}/contrasena`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            contrasenaActual,
            contrasenaNueva,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || 'Error al actualizar');
        return;
      }

      setModalPassVisible(false);
      setContrasenaActual('');
      setContrasenaNueva('');
      setContrasenaConfirmar('');
      setErrorMsg('');
      Alert.alert('Éxito', data.message);
    } catch (err) {
      console.error(err);
      setErrorMsg('Error de conexión');
    }
  };
  const validarContrasena = (password) => {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,}$/;
    return regex.test(password);
  };
  const cerrarSesion = async () => {
    console.log('Intentando cerrar sesión...');

    try {
      await AsyncStorage.removeItem('token');
      setUser(null);

      // Reset completo de la navegación para evitar re-renders en otras pestañas
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        })
      );
    } catch (error) {
      console.error('Error en logout:', error);
    }
  };

  return (
    <View style={styles.container}>
      <WaveBackground style={{ pointerEvents: 'none' }} />

      <ScrollView style={styles.contentWrapper} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 95 }}>
        <SectionTitle title="Menú" />

        <View style={styles.grid}>
           <MenuItem icon="calendar-outline" label="Calendario" onPress={() => navigation.navigate('Calendario')} />
           {esNombrado && (
           <MenuItem icon="trophy-outline" label="Calificación Asambleas"  onPress={() => navigation.navigate('CalificacionesAsambleas')}/>
           )}
          {(rol !== 'Asesoría') && (
          <MenuItem icon="bonfire-outline" label="Mi Asamblea"  onPress={() => navigation.navigate('MisAsambleas')}/>
          )}
          <MenuItem icon="dice-outline" label="Material"  onPress={() => navigation.navigate('Material')}/>
         
          <MenuItem icon="document-text-outline" label="Actas" onPress={() => Linking.openURL('https://drive.google.com/drive/folders/1lzrdK3J9b7JVNWCG8GT0Njuz2-LogfOB')} />
          
          <MenuItem icon="newspaper-outline" label="Docs Asambleas" onPress={() => Linking.openURL('https://drive.google.com/drive/folders/17cBGA5hulhUl53DNrEYgMAtbbtq-AGpW')} />
          <MenuItem icon="folder-open-outline" label="Carpeta General" onPress={() => Linking.openURL('https://drive.google.com/drive/folders/1xU_t1-8voZRPcwhQWz5_U38-D7liQzD-?usp=sharing')} />
          
          <MenuItem icon="lock-closed-outline" label="Contraseña" onPress={() => setModalPassVisible(true)}/>
          <MenuItem icon="finger-print-outline" label="Biometría" onPress={abrirModalBiometria}/>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={cerrarSesion}>
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
      {/* MODAL CAMBIAR CONTRASEÑA */}
      <Modal
        visible={modalPassVisible}
        transparent
        animationType="slide"
        onRequestClose={() => { setModalPassVisible(false); setErrorMsg(''); }}
      >
        {/* TOCAR AFUERA CIERRA */}
        <TouchableWithoutFeedback onPress={() => { setModalPassVisible(false); setErrorMsg(''); }}>
          <View style={styles.modalOverlay}>

            {/* CONTENIDO NO CIERRA */}
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Cambiar contraseña</Text>

                {/* Campo: Contraseña actual */}
                <View style={styles.inputRow}>
                  <TextInput
                    placeholder="Contraseña actual"
                    secureTextEntry={!mostrarContrasena}
                    value={contrasenaActual}
                    onChangeText={setContrasenaActual}
                    style={styles.inputFlex}
                  />
                  <TouchableOpacity
                    onPress={() => setMostrarContrasena(!mostrarContrasena)}
                    style={styles.eyeBtn}
                  >
                    <Ionicons
                      name={mostrarContrasena ? 'eye-off' : 'eye'}
                      size={22}
                      color="#555"
                    />
                  </TouchableOpacity>
                </View>

                {/* Campo: Nueva contraseña */}
                <View style={styles.inputRow}>
                  <TextInput
                    placeholder="Nueva contraseña"
                    secureTextEntry={!mostrarContrasena}
                    value={contrasenaNueva}
                    onChangeText={setContrasenaNueva}
                    style={styles.inputFlex}
                  />
                </View>

                {/* Campo: Confirmar nueva contraseña */}
                <View style={styles.inputRow}>
                  <TextInput
                    placeholder="Confirmar nueva contraseña"
                    secureTextEntry={!mostrarContrasena}
                    value={contrasenaConfirmar}
                    onChangeText={setContrasenaConfirmar}
                    style={styles.inputFlex}
                  />
                </View>


                {/* BOTONES */}
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => { setModalPassVisible(false); setErrorMsg(''); }}
                  >
                    <Text style={styles.cancelText}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={actualizarContrasena}
                  >
                    <Text style={{ color: '#fff' }}>Actualizar</Text>
                  </TouchableOpacity>
                </View>

                {/* Mensaje de error inline */}
                {errorMsg ? (
                  <Text style={styles.errorText}>{errorMsg}</Text>
                ) : null}
              </View>
            </TouchableWithoutFeedback>

          </View>
        </TouchableWithoutFeedback>
      </Modal>       

      {/* MODAL GESTIÓN DE BIOMETRÍA / PASSKEY */}
      <Modal
        visible={modalBiometriaVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalBiometriaVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalBiometriaVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Acceso Biométrico</Text>
                <Text style={{ fontSize: 13, color: '#555', textAlign: 'center', marginBottom: 14, lineHeight: 18 }}>
                  {!biometriaSoportada
                    ? 'Tu dispositivo o navegador actual no tiene biometría/Passkey configurada o requiere HTTPS.'
                    : biometriaActiva
                      ? 'Tienes el ingreso rápido biométrico activo sin almacenar contraseñas en texto plano.'
                      : 'Activa Face ID, huella o Passkey para iniciar sesión de forma rápida y segura.'}
                </Text>

                {msgBiometria ? (
                  <Text style={{ fontSize: 13, color: '#0E1525', textAlign: 'center', marginBottom: 10, fontWeight: '600' }}>
                    {msgBiometria}
                  </Text>
                ) : null}

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setModalBiometriaVisible(false)}
                    disabled={procesandoBiometria}
                  >
                    <Text style={styles.cancelText}>Cerrar</Text>
                  </TouchableOpacity>

                  {biometriaSoportada && (
                    <TouchableOpacity
                      style={[
                        styles.confirmBtn,
                        biometriaActiva && { backgroundColor: '#c0392b' },
                      ]}
                      onPress={biometriaActiva ? desactivarBiometria : activarBiometria}
                      disabled={procesandoBiometria}
                    >
                      {procesandoBiometria ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={{ color: '#fff', fontWeight: '600' }}>
                          {biometriaActiva ? 'Desactivar' : 'Activar'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
      <BottomNav navigation={navigation} />
    </View>
  );
}

function MenuItem({ icon, label, onPress, proximamente, onOpenProximamente }) {
  return (
    <TouchableOpacity 
      style={styles.item} 
      onPress={proximamente ? onOpenProximamente : onPress}
    >
      <Ionicons name={icon} size={28} color="#222" />
      <Text style={styles.itemText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 40,
  },

  contentWrapper: {
    flex: 1,
    zIndex: 10,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    flex: 1,
    marginTop: 30,
  },

  item: {
    width: '47%',
    height: 90,
    backgroundColor: '#E0E0E0',
    borderRadius: 30,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  itemText: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '500',
    color: '#222',
  },

  logoutBtn: {
    marginHorizontal: 40,
    marginTop: 10,
    backgroundColor: '#F2C066',
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: 'center',
    marginBottom: 20,
  },

  logoutText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 10,
    marginTop: 10,
  },
  confirmBtn: {
    flex: 1,
    marginTop: 20,
    backgroundColor: '#0E1525',
    paddingVertical: 14,
    borderRadius: 25,
    alignItems: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },

  cancelBtn: {
    flex: 1,
    marginTop: 20,
    backgroundColor: '#ccc',
    paddingVertical: 14,
    borderRadius: 25,
    alignItems: 'center',
    marginRight: 20,
  },

  cancelText: {
    color: '#000',
    fontWeight: '500',
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginTop: 10,
  },

  inputFlex: {
    flex: 1,
    paddingVertical: 10,
  },

  eyeBtn: {
    paddingLeft: 8,
    paddingVertical: 10,
  },

  errorText: {
    color: '#c0392b',
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },

});