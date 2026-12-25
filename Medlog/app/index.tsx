import { Redirect } from 'expo-router';
import { useUser } from '../contexts/UserContext';

export default function Index() {
  return <Redirect href={useUser().user ? '/home' : '/login'} />;
}
