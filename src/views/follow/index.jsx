import { useSelector, useDispatch } from 'react-redux'
import { setUser } from '@/store/slices/userslices'
import { Text, View, Button, Box } from 'react-native'
export default function Follow() {
    const user = useSelector((state) => state.user)
    const dispatch = useDispatch()
    return (
        <>
            <Box flex={1} bg="#fff" alignItems="center" justifyContent="center">
                <Text>Follow</Text>
                <Box
                    p="2"
                    bg="primary.500"
                    _text={{
                        fontSize: 'md',
                        fontWeight: 'medium',
                        color: 'warmGray.50',
                        letterSpacing: 'lg',
                    }}
                    shadow={2}
                    clssName="bg-[--bg-color] text-[--text-color]"
                >
                    This is a Box
                </Box>
                <Text>用户名: {user.name}</Text>
                <Button onPress={() => dispatch(setUser('吴彦祖'))}>更改名字</Button>
            </Box>
        </>
    )
}
