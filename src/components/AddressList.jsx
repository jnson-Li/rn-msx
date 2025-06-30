import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'

import React from 'react'
import { Text, View, FlatList } from 'react-native'
const AddressList = () => {
    return (
        <FlatList
            data={[1, 2, 3, 4]}
            renderItem={({ item, index }) => (
                <HStack className="w-full h-16 rounded-md px-2 mt-2 bg-[--color-background-primary50] items-center gap-2">
                    <Icon size={20} icon="&#xe629;" className="text-[--color-text]" />

                    <Image
                        source={require('../assets/images/avatar.png')}
                        style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                        }}
                    />
                    <Text className="text-[--color-text] text-[12px] font-bold">0x253e...daf3</Text>
                    <Icon size={18} className="text-[--color-text-subtle]" icon="&#xe624;" />
                    <Icon size={18} className="text-[--color-text-subtle]" icon="&#xe630;" />
                </HStack>
            )}
        />
    )
}

export default AddressList
