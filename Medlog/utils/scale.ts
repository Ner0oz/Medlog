import { Dimensions } from 'react-native';

// The screens were drawn for a phone 375 points wide. Tablets and browsers don't stretch them further than a large phone.
const width = Math.min(Dimensions.get('window').width, 440);
export const scale = (size: number) => (width / 375) * size;
