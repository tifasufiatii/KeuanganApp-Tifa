import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { initDb } from './db';
import { TransaksiProvider } from './context/TransaksiContext';
import Beranda from './screens/Beranda';
import Tambah from './screens/Tambah';

const Stack = createNativeStackNavigator();

function IsiAplikasi() {
  return (
    <TransaksiProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <Stack.Navigator
          initialRouteName="Beranda"
          screenOptions={{
            headerStyle: { backgroundColor: '#F7F7F5' },
            headerTintColor: '#111111',
            headerShadowVisible: false,
            headerTitleStyle: { fontWeight: '700', color: '#111111' },
          }}
        >
          <Stack.Screen
            name="Beranda"
            component={Beranda}
            options={{ title: 'KeuanganApp' }}
          />
          <Stack.Screen
            name="Tambah"
            component={Tambah}
            options={{ title: 'Transaksi' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </TransaksiProvider>
  );
}

export default function App() {
  return (
    <SQLiteProvider databaseName="keuangan.db" onInit={initDb}>
      <IsiAplikasi />
    </SQLiteProvider>
  );
}