// import WelcomeScreen from "../screens/WelcomeScreen";
// export default function WelcomeScreen();

// import DrugCalendarScreen from "../screens/DrugCalendarScreen";

// export default function Page() {
//   return <DrugCalendarScreen />;
// }



// import React from 'react';
// import TemplateScreen from '../screens/TemplateScreen';

// export default function Index() {
//   return <TemplateScreen />;
// }
// import ServicesScreen from '../screens/ServicesScreen';
// export default function Index(){ return <ServicesScreen />; }

// app/index.js
// import React from 'react';
// import { Stack } from 'expo-router';
// import ServicesScreen from '../screens/ServicesScreen';

// export default function Index() {
//   return (
//     <>
//       <Stack.Screen options={{ headerShown: false }} />
//       <ServicesScreen />
//     </>
//   );
// }

// import ServicesScreen from "../screens/ServicesScreen";
// export default function Page() {
//   return <ServicesScreen/>;
// }
import { Redirect } from 'expo-router';
export default function Index() { return <Redirect href="./login" />; }




