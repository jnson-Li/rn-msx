import { Text, View, Button } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { setUser } from '@/store/slices/userslices'
export default function Follow() {
    const user = useSelector((state) => state.user)
    const dispatch = useDispatch()
    return (
        <View>
            <Text>Follow</Text>
            <Text>用户名: {user.name}</Text>
            <Button title="更改名字" onPress={() => dispatch(setUser('吴彦祖'))} />
        </View>
    )
}
