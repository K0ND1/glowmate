import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../navigation/AppNavigator';

type RegisterScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Register'
>;

type Props = {
  navigation: RegisterScreenNavigationProp;
};

const API_URL = 'https://api.4477744.xyz';

const SKIN_TYPES = ["normal", "dry", "oily", "combination", "sensitive"];
const SKIN_CONDITIONS_OPTIONS = ["Acne", "Rosacea", "Eczema", "Psoriasis", "Hyperpigmentation"];
const ALLERGENS_OPTIONS = ["Linalool", "Limonene", "Geraniol", "Fragrance", "Parabens", "Sulfates"];

const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  
  const [skinType, setSkinType] = useState<string | null>(null);
  const [skinConditions, setSkinConditions] = useState<string[]>([]);
  const [allergens, setAllergens] = useState<string[]>([]);

  const [isSkinTypeModalVisible, setSkinTypeModalVisible] = useState(false);
  const [isSkinConditionsModalVisible, setSkinConditionsModalVisible] = useState(false);
  const [isAllergensModalVisible, setAllergensModalVisible] = useState(false);

  const validateEmail = (email: string) => {
    const re = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return re.test(String(email).toLowerCase());
  };

  const handleRegister = async () => {
    // Client-side validation
    if (!name.trim()) {
      Alert.alert('Błąd walidacji', 'Pole Imię nie może być puste.');
      return;
    }
    if (!validateEmail(email)) {
      Alert.alert('Błąd walidacji', 'Proszę podać poprawny adres email.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Błąd walidacji', 'Hasło musi mieć co najmniej 8 znaków.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Błąd walidacji', 'Hasła nie są takie same.');
      return;
    }
    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 13 || ageNum > 120) {
      Alert.alert('Błąd walidacji', 'Proszę podać wiek w zakresie 13-120 lat.');
      return;
    }
    if (!skinType) {
      Alert.alert('Błąd walidacji', 'Proszę wybrać typ cery.');
      return;
    }

    const payload = {
      email,
      password,
      name,
      age: ageNum,
      skinType,
      skinConditions,
      allergens,
    };

    try {
      const response = await fetch(`${API_URL}/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        await AsyncStorage.setItem('userToken', data.token);
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home', params: { token: data.token } }],
        });
      } else {
        const rawJson = await response.text();
        Alert.alert(
          `Błąd rejestracji (kod: ${response.status})`,
          `Wystąpił błąd.\n\nOdpowiedź serwera:\n${rawJson}`
        );
      }
    } catch (error) {
      Alert.alert('Błąd sieci', 'Nie można połączyć się z serwerem.');
    }
  };
  
  const toggleMultiSelectItem = (item: string, list: string[], setList: (list: string[]) => void) => {
    if (list.includes(item)) {
      setList(list.filter(i => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Rejestracja</Text>
      <TextInput style={styles.input} placeholder="Imię" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Hasło" value={password} onChangeText={setPassword} secureTextEntry />
      <TextInput style={styles.input} placeholder="Powtórz hasło" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
      <TextInput style={styles.input} placeholder="Wiek" value={age} onChangeText={setAge} keyboardType="numeric" />

      {/* Skin Type Selector */}
      <TouchableOpacity style={styles.input} onPress={() => setSkinTypeModalVisible(true)}>
        <Text style={styles.inputText}>{skinType || 'Wybierz typ cery'}</Text>
      </TouchableOpacity>

      {/* Skin Conditions Selector */}
      <TouchableOpacity style={styles.input} onPress={() => setSkinConditionsModalVisible(true)}>
        <Text style={styles.inputText}>{skinConditions.length > 0 ? skinConditions.join(', ') : 'Wybierz problemy skórne'}</Text>
      </TouchableOpacity>

      {/* Allergens Selector */}
      <TouchableOpacity style={styles.input} onPress={() => setAllergensModalVisible(true)}>
        <Text style={styles.inputText}>{allergens.length > 0 ? allergens.join(', ') : 'Wybierz alergeny'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Zarejestruj</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.linkButtonText}>Masz już konto? Zaloguj się</Text>
      </TouchableOpacity>

      {/* Modals */}
      <Modal visible={isSkinTypeModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <FlatList
              data={SKIN_TYPES}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.modalItem} onPress={() => { setSkinType(item); setSkinTypeModalVisible(false); }}>
                  <Text>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={isSkinConditionsModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <FlatList
              data={SKIN_CONDITIONS_OPTIONS}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.modalItem} onPress={() => toggleMultiSelectItem(item, skinConditions, setSkinConditions)}>
                  <Text style={{ fontWeight: skinConditions.includes(item) ? 'bold' : 'normal' }}>{item}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.button} onPress={() => setSkinConditionsModalVisible(false)}>
              <Text style={styles.buttonText}>Zatwierdź</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={isAllergensModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <FlatList
              data={ALLERGENS_OPTIONS}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.modalItem} onPress={() => toggleMultiSelectItem(item, allergens, setAllergens)}>
                  <Text style={{ fontWeight: allergens.includes(item) ? 'bold' : 'normal' }}>{item}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.button} onPress={() => setAllergensModalVisible(false)}>
              <Text style={styles.buttonText}>Zatwierdź</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFDD0', paddingHorizontal: 20, paddingVertical: 40 },
  title: { fontSize: 24, marginBottom: 20 },
  input: { width: '100%', height: 40, borderColor: 'gray', borderWidth: 1, borderRadius: 10, marginBottom: 10, padding: 10, backgroundColor: 'white', justifyContent: 'center' },
  inputText: { color: '#000' },
  button: { backgroundColor: '#2E8B57', paddingVertical: 15, borderRadius: 10, width: '100%', alignItems: 'center', marginTop: 10 },
  buttonText: { color: 'white', fontSize: 16 },
  linkButton: { marginTop: 20 },
  linkButtonText: { color: '#2E8B57', fontSize: 16 },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: 'white', padding: 20, borderRadius: 10, width: '80%', maxHeight: '80%' },
  modalItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
});

export default RegisterScreen;