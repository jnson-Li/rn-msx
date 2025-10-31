import React from 'react';
import {
  Modal,
  View,
  StyleSheet,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';

const { width, height } = Dimensions.get('window');

/**
 * 居中弹窗组件
 * @param {boolean} visible - 控制弹窗显示/隐藏
 * @param {function} onClose - 关闭弹窗的回调函数
 * @param {ReactNode} children - 弹窗内容
 * @param {boolean} closeOnBackdrop - 点击遮罩层是否关闭,默认true
 * @param {string} animationType - 动画类型: 'slide' | 'fade' | 'none',默认'fade'
 * @param {object} containerStyle - 自定义容器样式
 */
const CustomModal = ({
  visible = false,
  onClose,
  children,
  closeOnBackdrop = true,
  animationType = 'fade',
  containerStyle = {},
}) => {
  const handleBackdropPress = () => {
    if (closeOnBackdrop && onClose) {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType={animationType}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={handleBackdropPress}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={[styles.container, containerStyle]} className="bg-[--modal-bg-color]">
              {/* 内容区域 */}
              <View>{children}</View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};


const styles = StyleSheet.create({
  // 弹窗样式
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    borderRadius: 18,
    width: width * 0.85,
    maxHeight: height * 0.8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default CustomModal;