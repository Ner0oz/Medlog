// __mocks__/@expo/vector-icons.js
const React = require('react');
const { Text } = require('react-native');

// مكوّن وهمي لأيقونات Ionicons
const Ionicons = (props) => {
  return React.createElement(Text, props, props.name || 'Ionicon');
};

// مكوّن وهمي لأيقونات MaterialCommunityIcons
const MaterialCommunityIcons = (props) => {
  return React.createElement(Text, props, props.name || 'MCIcon');
};

module.exports = {
  Ionicons,
  MaterialCommunityIcons,
  default: {
    Ionicons,
    MaterialCommunityIcons,
  },
};
