import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  TouchableWithoutFeedback,
  Switch,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BottomNav from '../components/navbar';
import { UserContext } from '../context/UserContext';
import SectionTitle from '../components/TituloSeccion';
import WaveBackground from '../components/WaveBackground';
import { API_URL } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Coordinacion({ navigation }) {
  const { user } = useContext(UserContext);
  const [token, setToken] = useState(null);

  // Estados de datos
  const [tribus, setTribus] = useState([]);
  const [comites, setComites] = useState([]);
  const [cargandoDatos, setCargandoDatos] = useState(false);

  // Modales de gestión
  const [modalTribusVisible, setModalTribusVisible] = useState(false);
  const [modalComitesVisible, setModalComitesVisible] = useState(false);

  // Formulario nueva tribu
  const [mostrarFormTribu, setMostrarFormTribu] = useState(false);
  const [nombreTribu, setNombreTribu] = useState('');
  const [colorTribu, setColorTribu] = useState('#FF8C42');
  const [driveTribu, setDriveTribu] = useState('');
  const [guardandoTribu, setGuardandoTribu] = useState(false);

  // Formulario nuevo comité
  const [mostrarFormComite, setMostrarFormComite] = useState(false);
  const [nombreComite, setNombreComite] = useState('');
  const [puedeCrearActividadesComite, setPuedeCrearActividadesComite] = useState(false);
  const [puedePonerMultasComite, setPuedePonerMultasComite] = useState(false);
  const [guardandoComite, setGuardandoComite] = useState(false);
  const [comitesExpandidos, setComitesExpandidos] = useState({});

  // Confirmación eliminar
  const [deleteConfirm, setDeleteConfirm] = useState({ visible: false, tipo: null, item: null });

  // Modal limpiar datos / finalizar semestre
  const [limpiarModal, setLimpiarModal] = useState(false);
  const [limpiando, setLimpiando] = useState(false);

  const rol = user?.dirigente?.rol;
  const esCoordinacion = rol === 'Coordinación' || rol === 'ADMIN';

  useEffect(() => {
    AsyncStorage.getItem('token').then((t) => {
      setToken(t);
    });
  }, []);

  useEffect(() => {
    if (token && esCoordinacion) {
      cargarTribusYComites();
    }
  }, [token, esCoordinacion]);

  const cargarTribusYComites = async () => {
    setCargandoDatos(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [resTribus, resComites] = await Promise.all([
        fetch(`${API_URL}/tribus`, { headers }),
        fetch(`${API_URL}/comites/gestion`, { headers }),
      ]);

      if (resTribus.ok) {
        const dataTribus = await resTribus.json();
        setTribus(dataTribus);
      }
      if (resComites.ok) {
        const dataComites = await resComites.json();
        setComites(dataComites);
      }
    } catch (err) {
      console.error('Error cargando datos de coordinación:', err);
    } finally {
      setCargandoDatos(false);
    }
  };

  const toggleExpandComite = (nombre) => {
    setComitesExpandidos((prev) => ({
      ...prev,
      [nombre]: !prev[nombre],
    }));
  };

  const togglePermiso = async (comiteItem, permiso, valor) => {
    const nombre = typeof comiteItem === 'string' ? comiteItem : comiteItem.nombre;
    // Actualización optimista
    setComites((prev) =>
      prev.map((c) => {
        const cNombre = typeof c === 'string' ? c : c.nombre;
        if (cNombre === nombre) {
          return { ...c, [permiso]: valor };
        }
        return c;
      })
    );

    try {
      const res = await fetch(`${API_URL}/comite/permisos`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre,
          [permiso]: valor,
        }),
      });

      if (!res.ok) {
        // Revertir en caso de error
        setComites((prev) =>
          prev.map((c) => {
            const cNombre = typeof c === 'string' ? c : c.nombre;
            if (cNombre === nombre) {
              return { ...c, [permiso]: !valor };
            }
            return c;
          })
        );
        mostrarAlerta('Error', 'No se pudieron actualizar los permisos del comité');
      }
    } catch {
      setComites((prev) =>
        prev.map((c) => {
          const cNombre = typeof c === 'string' ? c : c.nombre;
          if (cNombre === nombre) {
            return { ...c, [permiso]: !valor };
          }
          return c;
        })
      );
      mostrarAlerta('Error', 'Error de conexión al actualizar permisos');
    }
  };

  const crearTribu = async () => {
    if (!nombreTribu.trim()) {
      mostrarAlerta('Campo requerido', 'El nombre de la tribu es obligatorio.');
      return;
    }

    setGuardandoTribu(true);
    try {
      const res = await fetch(`${API_URL}/tribu`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre: nombreTribu.trim(),
          color_hex: colorTribu,
          drive: driveTribu.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        mostrarAlerta('Error', data.error || 'No se pudo crear la tribu');
        return;
      }

      setNombreTribu('');
      setDriveTribu('');
      setColorTribu('#FF8C42');
      setMostrarFormTribu(false);
      mostrarAlerta('Éxito', 'Tribu creada correctamente');
      cargarTribusYComites();
    } catch {
      mostrarAlerta('Error', 'Error de conexión al crear la tribu');
    } finally {
      setGuardandoTribu(false);
    }
  };

  const eliminarTribu = async (id_tribu) => {
    try {
      const res = await fetch(`${API_URL}/tribu/${id_tribu}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        mostrarAlerta('Error', data.error || 'No se pudo eliminar la tribu');
        return;
      }
      setDeleteConfirm({ visible: false, tipo: null, item: null });
      mostrarAlerta('Éxito', 'Tribu eliminada correctamente');
      cargarTribusYComites();
    } catch {
      mostrarAlerta('Error', 'Error de conexión al eliminar la tribu');
    }
  };

  const crearComite = async () => {
    if (!nombreComite.trim()) {
      mostrarAlerta('Campo requerido', 'El nombre del comité es obligatorio.');
      return;
    }

    setGuardandoComite(true);
    try {
      const res = await fetch(`${API_URL}/comite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre: nombreComite.trim(),
          puede_crear_actividades: puedeCrearActividadesComite,
          puede_poner_multas: puedePonerMultasComite,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        mostrarAlerta('Error', data.error || 'No se pudo crear el comité');
        return;
      }

      setNombreComite('');
      setPuedeCrearActividadesComite(false);
      setPuedePonerMultasComite(false);
      setMostrarFormComite(false);
      mostrarAlerta('Éxito', 'Comité creado correctamente');
      cargarTribusYComites();
    } catch {
      mostrarAlerta('Error', 'Error de conexión al crear el comité');
    } finally {
      setGuardandoComite(false);
    }
  };

  const eliminarComite = async (item) => {
    const nombre = typeof item === 'string' ? item : item?.nombre;
    if (!nombre) return;
    try {
      const res = await fetch(`${API_URL}/comite`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nombre }),
      });
      const data = await res.json();
      if (!res.ok) {
        mostrarAlerta('Error', data.error || 'No se pudo eliminar el comité');
        return;
      }
      setDeleteConfirm({ visible: false, tipo: null, item: null });
      mostrarAlerta('Éxito', `Comité "${nombre}" eliminado`);
      cargarTribusYComites();
    } catch {
      mostrarAlerta('Error', 'Error de conexión al eliminar el comité');
    }
  };

  const limpiarDatos = async () => {
    setLimpiando(true);
    try {
      const res = await fetch(`${API_URL}/admin/limpiar-datos`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        mostrarAlerta('Error', data.error || 'No se pudo limpiar los datos');
        return;
      }
      setLimpiarModal(false);
      mostrarAlerta(
        '¡Semestre Finalizado!',
        'Se han eliminado los datos de actividades, asambleas, asistencias y sugerencias exitosamente.'
      );
    } catch {
      mostrarAlerta('Error', 'Error de conexión al limpiar datos');
    } finally {
      setLimpiando(false);
    }
  };

  const mostrarAlerta = (titulo, mensaje) => {
    if (Platform.OS === 'web') {
      window.alert(`${titulo}: ${mensaje}`);
    } else {
      Alert.alert(titulo, mensaje);
    }
  };

  if (!esCoordinacion) {
    return (
      <View style={styles.container}>
        <WaveBackground style={{ pointerEvents: 'none' }} />
        <View style={styles.contentWrapper}>
          <SectionTitle title="Coordinación" />
          <View style={styles.noAccess}>
            <Ionicons name="lock-closed-outline" size={48} color="#94A3B8" />
            <Text style={styles.noAccessText}>Acceso restringido</Text>
            <Text style={styles.noAccessSub}>Solo usuarios con rol de Coordinación pueden acceder a esta sección.</Text>
          </View>
        </View>
        <BottomNav navigation={navigation} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WaveBackground style={{ pointerEvents: 'none' }} />
      <SectionTitle title="Coordinación" />

      <ScrollView contentContainerStyle={styles.contentWrapper} showsVerticalScrollIndicator={false}>
        <MenuItem
          icon="people"
          label="Dirigentes"
          subtitle="Gestión y cargos de dirigentes"
          onPress={() => navigation.navigate('Diris')}
        />

        <MenuItem
          icon="flag"
          label="Tribus"
          subtitle="Crear y eliminar tribus"
          onPress={() => {
            setModalTribusVisible(true);
            cargarTribusYComites();
          }}
        />

        <MenuItem
          icon="briefcase"
          label="Comités"
          subtitle="Crear y eliminar comités"
          onPress={() => {
            setModalComitesVisible(true);
            cargarTribusYComites();
          }}
        />

        {/* Solo el botón de finalizar semestre, sin zona ni cajas adicionales */}
        <TouchableOpacity
          style={styles.finalizarBtn}
          onPress={() => setLimpiarModal(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="warning" size={18} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.finalizarBtnText}>Finalizar Semestre</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav navigation={navigation} />

      {/* MODAL GESTIÓN DE TRIBUS */}
      <Modal
        visible={modalTribusVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalTribusVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheetBox}>
            <View style={styles.modalSheetHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Gestión de Tribus</Text>
                <Text style={styles.modalSheetSubtitle}>Crear y eliminar tribus del sistema</Text>
              </View>
              <TouchableOpacity
                style={styles.closeIconBtn}
                onPress={() => {
                  setModalTribusVisible(false);
                  setMostrarFormTribu(false);
                }}
              >
                <Ionicons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalSheetScroll}>
              {/* Botón para desplegar formulario de nueva tribu */}
              <TouchableOpacity
                style={styles.toggleFormBtn}
                onPress={() => setMostrarFormTribu(!mostrarFormTribu)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={mostrarFormTribu ? 'chevron-up-circle-outline' : 'add-circle-outline'}
                  size={20}
                  color="#D97706"
                />
                <Text style={styles.toggleFormText}>
                  {mostrarFormTribu ? 'Ocultar formulario' : 'Nueva Tribu'}
                </Text>
              </TouchableOpacity>

              {/* Formulario Crear Tribu */}
              {mostrarFormTribu && (
                <View style={styles.formContainer}>
                  <Text style={styles.inputLabel}>Nombre de la Tribu</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej: Judá, Leví, Benjamín..."
                    placeholderTextColor="#94A3B8"
                    value={nombreTribu}
                    onChangeText={setNombreTribu}
                  />

                  <Text style={styles.inputLabel}>Color Distintivo</Text>
                  <View style={styles.colorPalette}>
                    {['#FF8C42', '#EF4444', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#14B8A6'].map(
                      (col) => (
                        <TouchableOpacity
                          key={col}
                          style={[
                            styles.colorChoice,
                            { backgroundColor: col },
                            colorTribu === col && styles.colorSelected,
                          ]}
                          onPress={() => setColorTribu(col)}
                        />
                      )
                    )}
                  </View>

                  <Text style={styles.inputLabel}>Enlace a Drive (Opcional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="https://drive.google.com/..."
                    placeholderTextColor="#94A3B8"
                    value={driveTribu}
                    onChangeText={setDriveTribu}
                  />

                  <TouchableOpacity
                    style={[styles.crearBtn, guardandoTribu && { opacity: 0.6 }]}
                    onPress={crearTribu}
                    disabled={guardandoTribu}
                    activeOpacity={0.85}
                  >
                    {guardandoTribu ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.crearBtnText}>Guardar Tribu</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Lista de tribus */}
              <Text style={styles.listSectionTitle}>Tribus Registradas ({tribus.length})</Text>

              {cargandoDatos ? (
                <ActivityIndicator size="small" color="#D97706" style={{ marginVertical: 20 }} />
              ) : tribus.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No hay tribus registradas.</Text>
                </View>
              ) : (
                tribus.map((t) => (
                  <View key={t.id_tribu} style={styles.listItemCard}>
                    <View style={styles.listItemLeft}>
                      <View style={[styles.colorDot, { backgroundColor: t.color_hex || '#FF8C42' }]} />
                      <View>
                        <Text style={styles.listItemTitle}>{t.nombre}</Text>
                        <Text style={styles.listItemSubtitle}>{t.puntos || 0} puntos acumulados</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.deleteIconBtn}
                      onPress={() => setDeleteConfirm({ visible: true, tipo: 'tribu', item: t })}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL GESTIÓN DE COMITÉS */}
      <Modal
        visible={modalComitesVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalComitesVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheetBox}>
            <View style={styles.modalSheetHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Gestión de Comités</Text>
                <Text style={styles.modalSheetSubtitle}>Administra integrantes, permisos y comités</Text>
              </View>
              <TouchableOpacity
                style={styles.closeIconBtn}
                onPress={() => {
                  setModalComitesVisible(false);
                  setMostrarFormComite(false);
                }}
              >
                <Ionicons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalSheetScroll}>
              {/* Botón para desplegar formulario de nuevo comité */}
              <TouchableOpacity
                style={styles.toggleFormBtn}
                onPress={() => setMostrarFormComite(!mostrarFormComite)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={mostrarFormComite ? 'chevron-up-circle-outline' : 'add-circle-outline'}
                  size={20}
                  color="#D97706"
                />
                <Text style={styles.toggleFormText}>
                  {mostrarFormComite ? 'Ocultar formulario' : 'Nuevo Comité'}
                </Text>
              </TouchableOpacity>

              {/* Formulario Crear Comité */}
              {mostrarFormComite && (
                <View style={styles.formContainer}>
                  <Text style={styles.inputLabel}>Nombre del Comité</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej: Logística, Eventos, Música..."
                    placeholderTextColor="#94A3B8"
                    value={nombreComite}
                    onChangeText={setNombreComite}
                  />

                  {/* Permisos iniciales */}
                  <Text style={[styles.inputLabel, { marginTop: 10 }]}>Permisos Iniciales</Text>
                  <View style={[styles.switchRow, { marginBottom: 8 }]}>
                    <View style={styles.switchInfo}>
                      <View style={[styles.permisoIconWrapper, { backgroundColor: '#CCFBF1' }]}>
                        <Ionicons name="calendar-outline" size={16} color="#0D9488" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.switchLabel}>Crear actividades</Text>
                        <Text style={styles.switchSublabel}>Programar en calendario</Text>
                      </View>
                    </View>
                    <Switch
                      value={puedeCrearActividadesComite}
                      onValueChange={setPuedeCrearActividadesComite}
                      trackColor={{ false: '#E2E8F0', true: '#99F6E4' }}
                      thumbColor={puedeCrearActividadesComite ? '#0D9488' : '#94A3B8'}
                    />
                  </View>

                  <View style={[styles.switchRow, { marginBottom: 10 }]}>
                    <View style={styles.switchInfo}>
                      <View style={[styles.permisoIconWrapper, { backgroundColor: '#FEF3C7' }]}>
                        <Ionicons name="cash-outline" size={16} color="#D97706" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.switchLabel}>Asignar multas</Text>
                        <Text style={styles.switchSublabel}>Aplicar multas a dirigentes</Text>
                      </View>
                    </View>
                    <Switch
                      value={puedePonerMultasComite}
                      onValueChange={setPuedePonerMultasComite}
                      trackColor={{ false: '#E2E8F0', true: '#FDE68A' }}
                      thumbColor={puedePonerMultasComite ? '#D97706' : '#94A3B8'}
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.crearBtn, guardandoComite && { opacity: 0.6 }]}
                    onPress={crearComite}
                    disabled={guardandoComite}
                    activeOpacity={0.85}
                  >
                    {guardandoComite ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.crearBtnText}>Guardar Comité</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Lista de comités */}
              <Text style={styles.listSectionTitle}>Comités Registrados ({comites.length})</Text>

              {cargandoDatos ? (
                <ActivityIndicator size="small" color="#D97706" style={{ marginVertical: 20 }} />
              ) : comites.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No hay comités registrados.</Text>
                </View>
              ) : (
                comites.map((c, i) => {
                  const nombre = typeof c === 'string' ? c : c.nombre;
                  const puedeCrear = Boolean(typeof c === 'object' && c.puede_crear_actividades);
                  const puedeMultar = Boolean(typeof c === 'object' && c.puede_poner_multas);
                  const integrantes = Array.isArray(c.integrantes) ? c.integrantes : [];
                  const expandido = Boolean(comitesExpandidos[nombre]);

                  return (
                    <View key={c.id_comite || i} style={styles.comiteCardWrapper}>
                      {/* Cabecera del comité */}
                      <TouchableOpacity
                        style={styles.comiteHeader}
                        onPress={() => toggleExpandComite(nombre)}
                        activeOpacity={0.85}
                      >
                        <View style={styles.comiteHeaderLeft}>
                          <View style={styles.comiteIconCircle}>
                            <Ionicons name="briefcase-outline" size={18} color="#D97706" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                              <Text style={styles.comiteTitle}>{nombre}</Text>
                              <View style={styles.integrantesCountBadge}>
                                <Ionicons name="people-outline" size={11} color="#64748B" />
                                <Text style={styles.integrantesCountText}>{integrantes.length}</Text>
                              </View>
                            </View>

                            {/* Badges de permisos actuales */}
                            <View style={styles.permissionBadgesRow}>
                              {puedeCrear ? (
                                <View style={[styles.badgePill, styles.badgeActividades]}>
                                  <Ionicons name="calendar" size={10} color="#0D9488" />
                                  <Text style={[styles.badgeText, { color: '#0F766E' }]}>Actividades</Text>
                                </View>
                              ) : null}

                              {puedeMultar ? (
                                <View style={[styles.badgePill, styles.badgeMultas]}>
                                  <Ionicons name="cash" size={10} color="#D97706" />
                                  <Text style={[styles.badgeText, { color: '#B45309' }]}>Multas</Text>
                                </View>
                              ) : null}

                              {!puedeCrear && !puedeMultar ? (
                                <Text style={styles.sinPermisosText}>Sin permisos delegados</Text>
                              ) : null}
                            </View>
                          </View>
                        </View>

                        <View style={styles.comiteHeaderRight}>
                          <TouchableOpacity
                            style={styles.deleteIconBtn}
                            onPress={() => setDeleteConfirm({ visible: true, tipo: 'comite', item: c })}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="trash-outline" size={17} color="#EF4444" />
                          </TouchableOpacity>
                          <Ionicons
                            name={expandido ? 'chevron-up' : 'chevron-down'}
                            size={18}
                            color="#94A3B8"
                            style={{ marginLeft: 6 }}
                          />
                        </View>
                      </TouchableOpacity>

                      {/* Contenido expandible: Permisos e Integrantes */}
                      {expandido && (
                        <View style={styles.comiteExpandedContent}>
                          {/* SECCIÓN PERMISOS */}
                          <View style={styles.sectionDivider} />
                          <Text style={styles.subSectionTitle}>Delegar Permisos</Text>

                          {/* Switch Crear Actividades */}
                          <View style={styles.switchRow}>
                            <View style={styles.switchInfo}>
                              <View style={[styles.permisoIconWrapper, { backgroundColor: '#CCFBF1' }]}>
                                <Ionicons name="calendar-outline" size={16} color="#0D9488" />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.switchLabel}>Crear actividades</Text>
                                <Text style={styles.switchSublabel}>
                                  Permite programar actividades en el calendario.
                                </Text>
                              </View>
                            </View>
                            <Switch
                              value={puedeCrear}
                              onValueChange={(val) => togglePermiso(c, 'puede_crear_actividades', val)}
                              trackColor={{ false: '#E2E8F0', true: '#99F6E4' }}
                              thumbColor={puedeCrear ? '#0D9488' : '#94A3B8'}
                            />
                          </View>

                          {/* Switch Poner Multas */}
                          <View style={[styles.switchRow, { marginTop: 8 }]}>
                            <View style={styles.switchInfo}>
                              <View style={[styles.permisoIconWrapper, { backgroundColor: '#FEF3C7' }]}>
                                <Ionicons name="cash-outline" size={16} color="#D97706" />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.switchLabel}>Asignar multas</Text>
                                <Text style={styles.switchSublabel}>
                                  Permite aplicar multas a otros dirigentes.
                                </Text>
                              </View>
                            </View>
                            <Switch
                              value={puedeMultar}
                              onValueChange={(val) => togglePermiso(c, 'puede_poner_multas', val)}
                              trackColor={{ false: '#E2E8F0', true: '#FDE68A' }}
                              thumbColor={puedeMultar ? '#D97706' : '#94A3B8'}
                            />
                          </View>

                          {/* SECCIÓN INTEGRANTES */}
                          <View style={styles.sectionDivider} />
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <Text style={styles.subSectionTitle}>
                              Integrantes ({integrantes.length})
                            </Text>
                          </View>

                          {integrantes.length === 0 ? (
                            <View style={styles.noIntegrantesCard}>
                              <Ionicons name="person-outline" size={20} color="#94A3B8" />
                              <Text style={styles.noIntegrantesText}>
                                No hay dirigentes asignados a este comité.
                              </Text>
                              <Text style={styles.noIntegrantesHint}>
                                Puedes asignarlos desde la sección de Dirigentes.
                              </Text>
                            </View>
                          ) : (
                            <View style={styles.integrantesList}>
                              {integrantes.map((m) => (
                                <View key={m.id_dirigente} style={styles.integranteRow}>
                                  <View style={styles.integranteAvatar}>
                                    {m.foto ? (
                                      <Image source={{ uri: m.foto }} style={styles.integranteImage} />
                                    ) : (
                                      <Ionicons name="person" size={14} color="#64748B" />
                                    )}
                                  </View>
                                  <View style={{ flex: 1 }}>
                                    <Text style={styles.integranteNombre}>
                                      {m.nombre} {m.apellido}
                                    </Text>
                                  </View>
                                  <View style={styles.integranteRolBadge}>
                                    <Text style={styles.integranteRolText}>{m.rol || 'Dirigente'}</Text>
                                  </View>
                                </View>
                              ))}
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL CONFIRMACIÓN ELIMINAR TRIBU / COMITÉ */}
      <Modal
        visible={deleteConfirm.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteConfirm({ visible: false, tipo: null, item: null })}
      >
        <TouchableWithoutFeedback onPress={() => setDeleteConfirm({ visible: false, tipo: null, item: null })}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.confirmBox}>
                <View style={styles.confirmIconContainer}>
                  <Ionicons name="trash-outline" size={28} color="#EF4444" />
                </View>
                <Text style={styles.confirmTitle}>
                  ¿Eliminar {deleteConfirm.tipo === 'tribu' ? 'Tribu' : 'Comité'}?
                </Text>
                <Text style={styles.confirmText}>
                  {deleteConfirm.tipo === 'tribu'
                    ? `¿Estás seguro de eliminar "${deleteConfirm.item?.nombre}"? Se desvincularán los dirigentes asociados y se limpiarán sus registros.`
                    : `¿Estás seguro de eliminar el comité "${typeof deleteConfirm.item === 'string' ? deleteConfirm.item : deleteConfirm.item?.nombre}"? Los dirigentes quedarán sin comité asignado.`}
                  {'\n\n'}
                  <Text style={{ fontWeight: '600', color: '#EF4444' }}>Esta acción no se puede deshacer.</Text>
                </Text>
                <View style={styles.modalButtonsRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setDeleteConfirm({ visible: false, tipo: null, item: null })}
                  >
                    <Text style={styles.cancelBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#EF4444' }]}
                    onPress={() => {
                      if (deleteConfirm.tipo === 'tribu') {
                        eliminarTribu(deleteConfirm.item?.id_tribu);
                      } else {
                        eliminarComite(deleteConfirm.item);
                      }
                    }}
                  >
                    <Text style={styles.actionBtnText}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* MODAL FINALIZAR SEMESTRE / LIMPIAR DATOS */}
      <Modal
        visible={limpiarModal}
        transparent
        animationType="fade"
        onRequestClose={() => setLimpiarModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => !limpiando && setLimpiarModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.confirmBox}>
                <View style={styles.confirmIconContainer}>
                  <Ionicons name="warning" size={32} color="#EF4444" />
                </View>
                <Text style={[styles.confirmTitle, { color: '#EF4444' }]}>Finalizar Semestre</Text>
                <Text style={styles.confirmTextBold}>
                  Esta acción eliminará de forma permanente los siguientes datos:
                </Text>

                <View style={styles.bulletList}>
                  <Text style={styles.bulletItem}>• Actividades de calendario</Text>
                  <Text style={styles.bulletItem}>• Asambleas</Text>
                  <Text style={styles.bulletItem}>• Calificaciones de asambleas</Text>
                  <Text style={styles.bulletItem}>• Asistencia de Exoditos</Text>
                  <Text style={styles.bulletItem}>• Asistencias de Dirigentes</Text>
                  <Text style={styles.bulletItem}>• Asistencia de Sinaí</Text>
                  <Text style={styles.bulletItem}>• Sugerencias de puntos</Text>
                </View>

                <Text style={styles.warningText}>
                  Esta acción NO se puede deshacer.
                </Text>

                <View style={styles.modalButtonsRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setLimpiarModal(false)}
                    disabled={limpiando}
                  >
                    <Text style={styles.cancelBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#EF4444' }, limpiando && { opacity: 0.6 }]}
                    onPress={limpiarDatos}
                    disabled={limpiando}
                  >
                    {limpiando ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.actionBtnText}>Sí, eliminar todo</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

/* Componente de tarjeta de opción con la misma estética de la app */
function MenuItem({ icon, label, subtitle, onPress }) {
  return (
    <TouchableOpacity
      style={styles.itemCard}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.iconWrapper}>
        <Ionicons name={icon} size={24} color="#D97706" />
      </View>
      <View style={styles.itemTextContainer}>
        <Text style={styles.itemTitle}>{label}</Text>
        <Text style={styles.itemSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingTop: 30,
  },
  contentWrapper: {
    padding: 20,
    paddingBottom: 110,
    zIndex: 10,
  },
  noAccess: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  noAccessText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '700',
    color: '#475569',
  },
  noAccessSub: {
    marginTop: 8,
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
  },

  /* Tarjetas idénticas a AsistenciaMenu / Menu */
  itemCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  itemTextContainer: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '400',
  },

  /* Botón directo Finalizar Semestre */
  finalizarBtn: {
    backgroundColor: '#EF4444',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 20,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  finalizarBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Modales desplegables de gestión */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSheetBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    width: '92%',
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
  },
  modalSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
  },
  modalSheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  modalSheetSubtitle: {
    fontSize: 13,
    color: '#64748B',
  },
  closeIconBtn: {
    backgroundColor: '#F1F5F9',
    padding: 6,
    borderRadius: 10,
  },
  modalSheetScroll: {
    maxHeight: 450,
  },
  toggleFormBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FCD34D',
    gap: 8,
  },
  toggleFormText: {
    color: '#B45309',
    fontWeight: '700',
    fontSize: 14,
  },
  formContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
    marginTop: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
    marginBottom: 6,
  },
  colorPalette: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 8,
  },
  colorChoice: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorSelected: {
    borderWidth: 3,
    borderColor: '#1E293B',
  },
  crearBtn: {
    backgroundColor: '#D97706',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  crearBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  listSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 10,
  },
  listItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  listItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  listItemSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  deleteIconBtn: {
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
  },
  emptyCard: {
    padding: 20,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
  },

  /* Modales de confirmación */
  confirmBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '88%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
  },
  confirmIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    fontWeight: '700',
    fontSize: 18,
    marginBottom: 8,
    textAlign: 'center',
    color: '#1E293B',
  },
  confirmText: {
    color: '#64748B',
    fontSize: 13,
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 18,
  },
  confirmTextBold: {
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  bulletList: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    width: '100%',
  },
  bulletItem: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
    fontWeight: '500',
  },
  warningText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 18,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 14,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  /* Gestión de Comités y Permisos */
  comiteCardWrapper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  comiteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  comiteHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  comiteIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  comiteTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  integrantesCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 3,
  },
  integrantesCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  permissionBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 4,
  },
  badgeActividades: {
    backgroundColor: '#CCFBF1',
  },
  badgeMultas: {
    backgroundColor: '#FEF3C7',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sinPermisosText: {
    fontSize: 11,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  comiteHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  comiteExpandedContent: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  subSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  switchInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  permisoIconWrapper: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  switchSublabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  noIntegrantesCard: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  noIntegrantesText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
  },
  noIntegrantesHint: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
  },
  integrantesList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  integranteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  integranteAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  integranteImage: {
    width: '100%',
    height: '100%',
  },
  integranteNombre: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  integranteRolBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  integranteRolText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
});
