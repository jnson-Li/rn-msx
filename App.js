// export default function App() {
//     const colorScheme = useColorScheme() // 'dark' | 'light'
//     console.log(colorScheme, '888')

//     return (
//         <View>
//             <Text className="text-[#f90] dark:text-red">
//                 Open up App.js to start working on your app!你4
//             </Text>
//             <StatusBar />
//         </View>
//     )
// }

// import { ThemeProvider } from './theme/ThemeContext'
import { StatusBar } from 'expo-status-bar'
// import { Text, View, Button, useColorScheme } from 'react-native'
import { ThemeProvider } from './src/hooks/ThemeContext.js'
import Main from './src/views/main.js'
import './global.css'

export default function App() {
    return (
        <ThemeProvider>
            <Main />
            <StatusBar style="auto" />
        </ThemeProvider>
    )
}
