import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  FlatList,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 375;

interface Role {
  id: string;
  name: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}

interface RoleSelectionProps {
  selectedRole: string | null;
  onRoleSelect: (roleId: string) => void;
}

const roles: Role[] = [
  { id: 'fullstack', name: 'Full Stack Developer', icon: 'web' },
  { id: 'frontend', name: 'Frontend Developer', icon: 'monitor-dashboard' },
  { id: 'backend', name: 'Backend Developer', icon: 'server' },
  { id: 'mobile', name: 'Mobile Developer', icon: 'cellphone' },
  { id: 'devops', name: 'DevOps Engineer', icon: 'cloud-sync' },
  { id: 'data', name: 'Data Scientist', icon: 'chart-arc' },
  { id: 'ai', name: 'AI/ML Engineer', icon: 'robot-confused-outline' },
  { id: 'qa', name: 'QA Engineer', icon: 'bug-check-outline' },
  { id: 'security', name: 'Security Engineer', icon: 'shield-lock-outline' },
  { id: 'blockchain', name: 'Blockchain Developer', icon: 'link-variant' },
  { id: 'game', name: 'Game Developer', icon: 'controller-classic-outline' },
  { id: 'cloud', name: 'Cloud Architect', icon: 'microsoft-azure' },
  { id: 'uiux', name: 'UI/UX Designer', icon: 'palette-outline' },
  { id: 'product', name: 'Product Manager', icon: 'briefcase-account-outline' },
  { id: 'technical', name: 'Technical Writer', icon: 'file-document-edit-outline' },
  { id: 'solutions', name: 'Solutions Architect', icon: 'office-building-cog-outline' },
  { id: 'database', name: 'Database Administrator', icon: 'database-outline' },
  { id: 'cybersecurity', name: 'Cybersecurity Analyst', icon: 'shield-check-outline' },
  { id: 'network', name: 'Network Engineer', icon: 'network-outline' },
  { id: 'embedded', name: 'Embedded Systems Engineer', icon: 'chip' },
  { id: 'automation', name: 'Automation Engineer', icon: 'robot-industrial' },
  { id: 'performance', name: 'Performance Engineer', icon: 'speedometer' },
  { id: 'reliability', name: 'Reliability Engineer', icon: 'shield-check' },
  { id: 'platform', name: 'Platform Engineer', icon: 'rocket-launch-outline' },
  { id: 'site', name: 'Site Reliability Engineer', icon: 'server-network' },
  { id: 'analytics', name: 'Data Analyst', icon: 'google-analytics' },
  { id: 'mlops', name: 'MLOps Engineer', icon: 'brain' },
  { id: 'research', name: 'Research Scientist', icon: 'microscope' },
  { id: 'consultant', name: 'Technical Consultant', icon: 'account-tie' },
  { id: 'architect', name: 'Software Architect', icon: 'domain' },
  { id: 'lead', name: 'Tech Lead', icon: 'account-star' },
  { id: 'principal', name: 'Principal Engineer', icon: 'crown' },
  { id: 'director', name: 'Engineering Director', icon: 'account-tie-voice' },
  { id: 'vp', name: 'VP of Engineering', icon: 'account-hard-hat' },
  { id: 'cto', name: 'CTO', icon: 'shield-crown' },
];

export default function RoleSelection({ selectedRole, onRoleSelect }: RoleSelectionProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const numColumns = 2;

  const renderRoleCard = ({ item }: { item: Role }) => {
    const isSelected = selectedRole === item.id;
    return (
      <TouchableOpacity
        style={[
          styles.roleCard,
          { backgroundColor: colors.lightGray },
          isSelected && { borderColor: colors.primary, borderWidth: 2 }
        ]}
        onPress={() => onRoleSelect(item.id)}
        activeOpacity={0.7}
      >
        <View style={[
          styles.iconContainer, 
          { backgroundColor: isSelected ? 'rgba(23, 208, 140, 0.12)' : colors.lightGray }
        ]}>
          <MaterialCommunityIcons 
            name={item.icon} 
            size={isSelected ? 32 : 28} 
            color={isSelected ? colors.primary : colors.gray} 
          />
        </View>
        <Text style={[
          styles.roleName, 
          { color: colors.text },
          isSelected && { color: colors.primary, fontWeight: '800' }
        ]}>
          {item.name}
        </Text>
        {isSelected && (
          <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
            <MaterialCommunityIcons name="check" size={12} color="#000000" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={roles}
        renderItem={renderRoleCard}
        keyExtractor={(item) => item.id}
        numColumns={numColumns}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 100 + insets.bottom }
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Professional Path</Text>
            <Text style={styles.subtitle}>Choose your specialization to begin tailored prep</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  header: {
    marginBottom: 24,
    marginTop: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  roleCard: {
    width: (width - 56) / 2,
    borderRadius: 24,
    padding: 20,
    minHeight: 160,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  roleName: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 18,
  },
  checkBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
