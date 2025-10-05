// // app/index.js
// import { Redirect } from "expo-router";
// import { useUser } from "../contexts/UserContext";
// import { ActivityIndicator, View } from "react-native";  
// export default function Index() {
//   const { user, loading } = useUser();

//   if (loading) {
//     return (
//       <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
//         <ActivityIndicator size="large" />
//       </View>
//     );
//   }

//   if (user) {
//     return <Redirect href="./home" />;
//   } else {
//     return <Redirect href="./login" />;
//   }

// }
// app/index.tsx
import { Redirect } from "expo-router";

export default function Index() {
  return <Redirect href="./(main)/home" />;
}

