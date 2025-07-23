import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Image,
} from 'react-native'
import { Button, ButtonText } from '@/components/ui/button'
import { Center } from '@/components/ui/center'
import { Heading } from '@/components/ui/heading'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import { Icon as GUIcon, CloseIcon } from '@/components/ui/icon'
import { AlertContext } from '@/layout/AlertContext'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/Icon'
import NoProfilePictureDark from '@/assets/images/us-trade/NoProfilePictureDark.png'
import NoProfilePictureLight from '@/assets/images/us-trade/NoProfilePictureLight.png'
import successStatus from '@/assets/images/us-trade/success-status.png'
import unpassBlack from '@/assets/images/us-trade/upass_black.png'
import unpassWhite from '@/assets/images/us-trade/unpass_white.png'
import { setKYCstate } from '@/store/slices/homeslices'
import * as ImagePicker from 'expo-image-picker'
import * as Linking from 'expo-linking'
const IdVerificationModal = () => {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { t, i18n } = useTranslation()
    const [stage, setStage] = useState('home')
    const theme = useSelector((state) => state.user.theme)
    const { KYCstate } = useSelector((state) => state.home)
    const [status, requestPermission] = ImagePicker.useMediaLibraryPermissions()
    const [showModal, setShowModal] = useState(false)
    const [selectedImages, setSelectedImages] = useState([])
    const tipConfigs = {
        driving_license: t('stonks_please_take_photo_back_your_license'),
        identity_card: t('stonks_please_upload_id_car'),
        permanent_card: t('stonks_please_take_photos_information_clear_complete'),
        passport: t('stonks_take_entire_passport_photo_page'),
    }

    const handelSend = async () => {
        console.log(status, 'requestPermission', res)
        if (status !== 'granted') {
            setShowModal(true)
        }
        handlePickAndUpload()
    }
    const handlePickAndUpload = async () => {
        try {
            // 1. 选择图片
            const uris = await pickImages()
            if (uris.length === 0) return

            setSelectedImages(uris)

            // 2. 上传图片
            // const result = await uploadMultipleImages(uris)
        } catch (error) {
            console.log(error)
        }
    }

    const pickImages = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false, // 多选时不允许裁剪单张图片
            allowsMultipleSelection: true, // 关键参数：启用多选
            selectionLimit: 2, // 限制最多选择2张（可选）
            quality: 0.7,
        })

        if (!result.canceled) {
            return result.assets.map((asset) => asset.uri) // 返回选中的图片URI数组
        }
        return []
    }
    return (
        <View>
            {KYCstate === 'home' ? (
                <View className="flex-1">
                    <View className="flex flex-col gap-[8px] px-4">
                        <Text className="font-[500] text-[16px] text-[--color-text]">{`${t(
                            'stonks_confirm_your_identity',
                        )}`}</Text>
                        <Text className="text-[--color-text-weak]">{`${t(
                            'stonks_infor_verify_your_identity',
                        )}`}</Text>
                    </View>
                    <Text className="mt-[32px] px-4 mb-[16px]">{`${t('stonks_choose_following_options')}`}</Text>
                    <VStack className="px-4">
                        <TouchableOpacity
                            onPress={() => dispatch(setKYCstate('driving_license'))}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <Text className="text-[--color-text]">{`${t('stonks_upload_your_license')}`}</Text>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => dispatch(setKYCstate('identity_card'))}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <Text className="text-[--color-text]">{`${t('stonks_id_card')}`}</Text>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => dispatch(setKYCstate('permanent_card'))}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <Text className="text-[--color-text]">{`${t('stonks_permanent_residence_card')}`}</Text>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => dispatch(setKYCstate('passport'))}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <Text className="text-[--color-text]">{`${t('stonks_upload_your_passport')}`}</Text>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </TouchableOpacity>
                    </VStack>
                </View>
            ) : (
                <VStack className="flex-1 px-4">
                    <Text className="font-[500] text-[16px] text-[--color-text]">{`${t(
                        'stonks_upload_your_document',
                    )}`}</Text>
                    <Text className="text-[--color-text-weak] mt-4 mb-8">
                        {tipConfigs[KYCstate]}
                    </Text>
                    <Image
                        source={theme == 'light' ? NoProfilePictureLight : NoProfilePictureDark}
                        style={{
                            width: '100%',
                            height: 200,
                        }}
                        resizeMode="contain"
                    />
                    <TouchableOpacity
                        className="w-full h-14 rounded-full mt-8 px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => handelSend()}
                    >
                        <Text className="text-[--color-text-high] text-lg">
                            {t('stonks_upload_photo')}
                        </Text>
                    </TouchableOpacity>
                </VStack>
            )}

            {/* 预览选中的图片 */}
            <View className="items-center justify-center ">
                {selectedImages.map((uri, index) => (
                    <Image key={index} source={{ uri }} />
                ))}
            </View>
            <Modal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false)
                }}
                size="md"
            >
                <ModalBackdrop />
                <ModalContent className="bg-[--color-background-primary50]">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            请求相册权限
                        </Heading>
                        <ModalCloseButton>
                            <GUIcon
                                as={CloseIcon}
                                size="md"
                                className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                            />
                        </ModalCloseButton>
                    </ModalHeader>
                    <ModalBody>
                        <Text className="text-[--color-text]">
                            您当前没有访问相册权限，请允许访问相册以继续。
                        </Text>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            variant="outline"
                            action="secondary"
                            onPress={() => {
                                setShowModal(false)
                            }}
                        >
                            <ButtonText>取消</ButtonText>
                        </Button>
                        <Button
                            onPress={() => {
                                setShowModal(false)
                                Linking.openSettings()
                            }}
                        >
                            <ButtonText>去设置</ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </View>
    )
}

export default IdVerificationModal
