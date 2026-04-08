import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../stores/themeStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

interface Technology {
  id: string;
  name: string;
  category: string;
}

interface TechnologySelectionProps {
  testType: 'technical' | 'aptitude' | 'soft_skills' | 'hr';
  selectedRole: string;
  selectedTechnologies: string[];
  onTechnologyToggle: (techId: string) => void;
  onSetSelectedTechnologies: (nextIds: string[]) => void;
  onProceed: () => void;
}

// ... the bulky roleTechnologies ...
const roleTechnologies: Record<string, Technology[]> = {
  fullstack: [
    { id: 'react', name: 'React', category: 'Frontend' },
    { id: 'nodejs', name: 'Node.js', category: 'Backend' },
    { id: 'express', name: 'Express.js', category: 'Backend' },
    { id: 'mongodb', name: 'MongoDB', category: 'Database' },
    { id: 'postgresql', name: 'PostgreSQL', category: 'Database' },
    { id: 'typescript', name: 'TypeScript', category: 'Language' },
    { id: 'javascript', name: 'JavaScript', category: 'Language' },
    { id: 'python', name: 'Python', category: 'Language' },
    { id: 'docker', name: 'Docker', category: 'DevOps' },
    { id: 'aws', name: 'AWS', category: 'Cloud' },
  ],
  frontend: [
    { id: 'react', name: 'React', category: 'Framework' },
    { id: 'nextjs', name: 'Next.js', category: 'Framework' },
    { id: 'typescript', name: 'TypeScript', category: 'Language' },
    { id: 'javascript', name: 'JavaScript', category: 'Language' },
    { id: 'tailwind', name: 'Tailwind CSS', category: 'Styling' },
    { id: 'vite', name: 'Vite', category: 'Build Tool' },
    { id: 'webpack', name: 'Webpack', category: 'Build Tool' },
    { id: 'vue', name: 'Vue.js', category: 'Framework' },
    { id: 'angular', name: 'Angular', category: 'Framework' },
    { id: 'svelte', name: 'Svelte', category: 'Framework' },
    { id: 'gatsby', name: 'Gatsby', category: 'Framework' },
    { id: 'nuxt', name: 'Nuxt.js', category: 'Framework' },
    { id: 'remix', name: 'Remix', category: 'Framework' },
    { id: 'solid', name: 'Solid.js', category: 'Framework' },
    { id: 'qwik', name: 'Qwik', category: 'Framework' },
    { id: 'alpine', name: 'Alpine.js', category: 'Framework' },
    { id: 'htmx', name: 'HTMX', category: 'Framework' },
    { id: 'css', name: 'CSS3', category: 'Styling' },
    { id: 'sass', name: 'SASS', category: 'Styling' },
    { id: 'less', name: 'LESS', category: 'Styling' },
    { id: 'styled-components', name: 'Styled Components', category: 'Styling' },
    { id: 'emotion', name: 'Emotion', category: 'Styling' },
    { id: 'chakra', name: 'Chakra UI', category: 'UI Library' },
    { id: 'ant', name: 'Ant Design', category: 'UI Library' },
    { id: 'material', name: 'Material-UI', category: 'UI Library' },
    { id: 'bootstrap', name: 'Bootstrap', category: 'UI Framework' },
    { id: 'tailwindui', name: 'Tailwind UI', category: 'UI Library' },
    { id: 'shadcn', name: 'shadcn/ui', category: 'UI Library' },
    { id: 'framer', name: 'Framer Motion', category: 'Animation' },
    { id: 'gsap', name: 'GSAP', category: 'Animation' },
    { id: 'three', name: 'Three.js', category: 'Graphics' },
    { id: 'd3', name: 'D3.js', category: 'Visualization' },
    { id: 'chart', name: 'Chart.js', category: 'Visualization' },
    { id: 'recharts', name: 'Recharts', category: 'Visualization' },
    { id: 'storybook', name: 'Storybook', category: 'Testing' },
    { id: 'jest', name: 'Jest', category: 'Testing' },
    { id: 'vitest', name: 'Vitest', category: 'Testing' },
    { id: 'cypress', name: 'Cypress', category: 'Testing' },
    { id: 'playwright', name: 'Playwright', category: 'Testing' },
    { id: 'pwa', name: 'PWA', category: 'Progressive Web' },
  ],
  backend: [
    { id: 'nodejs', name: 'Node.js', category: 'Runtime' },
    { id: 'fastapi', name: 'FastAPI', category: 'Framework' },
    { id: 'django', name: 'Django', category: 'Framework' },
    { id: 'flask', name: 'Flask', category: 'Framework' },
    { id: 'spring', name: 'Spring Boot', category: 'Framework' },
    { id: 'express', name: 'Express.js', category: 'Framework' },
    { id: 'nestjs', name: 'NestJS', category: 'Framework' },
    { id: 'postgresql', name: 'PostgreSQL', category: 'Database' },
    { id: 'mongodb', name: 'MongoDB', category: 'Database' },
    { id: 'redis', name: 'Redis', category: 'Cache' },
    { id: 'graphql', name: 'GraphQL', category: 'API' },
    { id: 'rest', name: 'REST API', category: 'API' },
    { id: 'grpc', name: 'gRPC', category: 'API' },
    { id: 'mysql', name: 'MySQL', category: 'Database' },
    { id: 'oracle', name: 'Oracle', category: 'Database' },
    { id: 'sqlserver', name: 'SQL Server', category: 'Database' },
    { id: 'sqlite', name: 'SQLite', category: 'Database' },
    { id: 'firebase', name: 'Firebase', category: 'Backend' },
    { id: 'supabase', name: 'Supabase', category: 'Backend' },
    { id: 'hasura', name: 'Hasura', category: 'Backend' },
  ],
  mobile: [
    { id: 'react-native', name: 'React Native', category: 'Framework' },
    { id: 'flutter', name: 'Flutter', category: 'Framework' },
    { id: 'swift', name: 'Swift', category: 'iOS' },
    { id: 'kotlin', name: 'Kotlin', category: 'Android' },
    { id: 'firebase', name: 'Firebase', category: 'Backend' },
  ],
  devops: [
    { id: 'docker', name: 'Docker', category: 'Container' },
    { id: 'kubernetes', name: 'Kubernetes', category: 'Orchestration' },
    { id: 'jenkins', name: 'Jenkins', category: 'CI/CD' },
    { id: 'aws', name: 'AWS', category: 'Cloud' },
    { id: 'terraform', name: 'Terraform', category: 'IaC' },
  ],
  data: [
    { id: 'python', name: 'Python', category: 'Language' },
    { id: 'sql', name: 'SQL', category: 'Language' },
    { id: 'pandas', name: 'Pandas', category: 'Library' },
    { id: 'spark', name: 'Spark', category: 'Platform' },
    { id: 'tableau', name: 'Tableau', category: 'Visualization' },
  ],
  ai: [
    { id: 'python', name: 'Python', category: 'Language' },
    { id: 'pytorch', name: 'PyTorch', category: 'Deep Learning' },
    { id: 'tensorflow', name: 'TensorFlow', category: 'Deep Learning' },
    { id: 'scikit-learn', name: 'Scikit-Learn', category: 'ML' },
    { id: 'openai', name: 'OpenAI API', category: 'LLM' },
  ],
  qa: [
    { id: 'selenium', name: 'Selenium', category: 'Web' },
    { id: 'cypress', name: 'Cypress', category: 'Web' },
    { id: 'jest', name: 'Jest', category: 'Unit' },
    { id: 'appium', name: 'Appium', category: 'Mobile' },
  ],
  security: [
    { id: 'wireshark', name: 'Wireshark', category: 'Network' },
    { id: 'metasploit', name: 'Metasploit', category: 'PenTest' },
    { id: 'nmap', name: 'Nmap', category: 'Scanner' },
  ],
  blockchain: [
    { id: 'solidity', name: 'Solidity', category: 'Language' },
    { id: 'ethereum', name: 'Ethereum', category: 'Platform' },
    { id: 'ethers', name: 'Ethers.js', category: 'Library' },
  ],
  game: [
    { id: 'unity', name: 'Unity', category: 'Engine' },
    { id: 'unreal', name: 'Unreal Engine', category: 'Engine' },
    { id: 'csharp', name: 'C#', category: 'Language' },
    { id: 'cpp', name: 'C++', category: 'Language' },
  ],
  uiux: [
    { id: 'figma', name: 'Figma', category: 'Design' },
    { id: 'adobe-xd', name: 'Adobe XD', category: 'Design' },
    { id: 'sketch', name: 'Sketch', category: 'Design' },
  ],
} as const;

const aptitudeTopics: Technology[] = [
  { id: 'logic-series', name: 'Number Series', category: 'Logical Reasoning' },
  { id: 'logic-coding', name: 'Coding-Decoding', category: 'Logical Reasoning' },
  { id: 'logic-analogy', name: 'Analogies', category: 'Logical Reasoning' },
  { id: 'logic-syllogism', name: 'Syllogisms', category: 'Logical Reasoning' },
  { id: 'quant-time', name: 'Time & Work', category: 'Quantitative' },
  { id: 'quant-profit', name: 'Profit & Loss', category: 'Quantitative' },
  { id: 'quant-interest', name: 'Simple Interest', category: 'Quantitative' },
  { id: 'quant-probability', name: 'Probability', category: 'Quantitative' },
  { id: 'verbal-reading', name: 'Reading Comp', category: 'Verbal Ability' },
  { id: 'verbal-vocab', name: 'Vocab & Synonyms', category: 'Verbal Ability' },
  { id: 'verbal-grammar', name: 'Grammar', category: 'Verbal Ability' },
];

const hrTopics: Technology[] = [
  { id: 'hr-intro', name: 'Introduction', category: 'Common' },
  { id: 'hr-swot', name: 'Strengths/Weaknesses', category: 'Common' },
  { id: 'hr-company', name: 'Company Knowledge', category: 'Common' },
  { id: 'hr-conflict', name: 'Conflict Resolution', category: 'Situational' },
  { id: 'hr-leadership', name: 'Leadership Style', category: 'Situational' },
  { id: 'hr-adapt', name: 'Adaptability', category: 'Situational' },
  { id: 'hr-goals', name: 'Career Goals', category: 'Future' },
  { id: 'hr-motivation', name: 'Motivation', category: 'Future' },
];

const softSkillsTopics: Technology[] = [
  { id: 'soft-listen', name: 'Active Listening', category: 'Communication' },
  { id: 'soft-clarity', name: 'Clarity & Brevity', category: 'Communication' },
  { id: 'soft-feedback', name: 'Giving Feedback', category: 'Communication' },
  { id: 'soft-collab', name: 'Collaboration', category: 'Teamwork' },
  { id: 'soft-leadership', name: 'Leadership', category: 'Teamwork' },
  { id: 'soft-problem', name: 'Problem Solving', category: 'Critical Thinking' },
  { id: 'soft-adapt', name: 'Adaptability', category: 'Flexibility' },
  { id: 'soft-time', name: 'Time Management', category: 'Productivity' },
  { id: 'soft-creativity', name: 'Creativity', category: 'Innovation' },
  { id: 'soft-communication', name: 'Communication Skills', category: 'Communication' },
  { id: 'soft-negotiation', name: 'Negotiation', category: 'Business' },
  { id: 'soft-conflict', name: 'Conflict Resolution', category: 'Teamwork' },
  { id: 'soft-mentorship', name: 'Mentorship', category: 'Leadership' },
  { id: 'soft-decision', name: 'Decision Making', category: 'Management' },
  { id: 'soft-strategic', name: 'Strategic Thinking', category: 'Planning' },
  { id: 'soft-analytical', name: 'Analytical Skills', category: 'Analysis' },
  { id: 'soft-emotional', name: 'Emotional Intelligence', category: 'Soft Skills' },
  { id: 'soft-interpersonal', name: 'Interpersonal Skills', category: 'Communication' },
  { id: 'soft-presentation', name: 'Presentation Skills', category: 'Communication' },
  { id: 'soft-project', name: 'Project Management', category: 'Management' },
  { id: 'soft-agile', name: 'Agile/Scrum', category: 'Methodology' },
  { id: 'soft-lean', name: 'Lean Principles', category: 'Process' },
  { id: 'soft-sixsigma', name: 'Six Sigma', category: 'Quality' },
  { id: 'soft-kaizen', name: 'Continuous Improvement', category: 'Process' },
  { id: 'soft-stakeholder', name: 'Stakeholder Management', category: 'Business' },
  { id: 'soft-budget', name: 'Budget Management', category: 'Business' },
  { id: 'soft-risk', name: 'Risk Management', category: 'Business' },
  { id: 'soft-vendor', name: 'Vendor Management', category: 'Business' },
  { id: 'soft-compliance', name: 'Compliance & Governance', category: 'Business' },
  { id: 'soft-ethics', name: 'Business Ethics', category: 'Professional' },
  { id: 'soft-diversity', name: 'Diversity & Inclusion', category: 'Culture' },
  { id: 'soft-wellness', name: 'Work-Life Balance', category: 'Personal' },
  { id: 'soft-resilience', name: 'Resilience & Stress Management', category: 'Personal' },
  { id: 'soft-learning', name: 'Continuous Learning', category: 'Development' },
  { id: 'soft-networking', name: 'Professional Networking', category: 'Career' },
  { id: 'soft-remote', name: 'Remote Work Skills', category: 'Work Style' },
  { id: 'soft-crossfunctional', name: 'Cross-Functional Collaboration', category: 'Teamwork' },
  { id: 'soft-customer', name: 'Customer Service', category: 'Business' },
  { id: 'soft-sales', name: 'Sales & Persuasion', category: 'Business' },
  { id: 'soft-marketing', name: 'Marketing Fundamentals', category: 'Business' },
  { id: 'soft-data', name: 'Data Literacy', category: 'Skills' },
  { id: 'soft-cybersecurity', name: 'Cybersecurity Awareness', category: 'Security' },
  { id: 'soft-ai', name: 'AI & Automation Skills', category: 'Technology' },
  { id: 'soft-sustainability', name: 'Sustainability Knowledge', category: 'Business' },
  { id: 'soft-global', name: 'Global Business Awareness', category: 'Business' },
  { id: 'soft-entrepreneurship', name: 'Entrepreneurship', category: 'Business' },
  { id: 'soft-innovation', name: 'Innovation Management', category: 'Strategy' },
  { id: 'change-management', name: 'Change Management', category: 'Leadership' },
  { id: 'process-improvement', name: 'Process Improvement', category: 'Operations' },
  { id: 'quality-assurance', name: 'Quality Assurance', category: 'Operations' },
  { id: 'business-acumen', name: 'Business Acumen', category: 'Business' },
  { id: 'financial-literacy', name: 'Financial Literacy', category: 'Business' },
  { id: 'legal-compliance', name: 'Legal Compliance', category: 'Business' },
  { id: 'public-speaking', name: 'Public Speaking', category: 'Communication' },
  { id: 'technical-writing', name: 'Technical Writing', category: 'Communication' },
  { id: 'documentation', name: 'Documentation Skills', category: 'Technical' },
  { id: 'knowledge-management', name: 'Knowledge Management', category: 'Information' },
  { id: 'research-skills', name: 'Research Skills', category: 'Analysis' },
  { id: 'critical-thinking', name: 'Critical Thinking', category: 'Analysis' },
  { id: 'design-thinking', name: 'Design Thinking', category: 'Innovation' },
  { id: 'systems-thinking', name: 'Systems Thinking', category: 'Analysis' },
];

export default function TechnologySelection({
  testType,
  selectedRole,
  selectedTechnologies,
  onTechnologyToggle,
  onSetSelectedTechnologies,
  onProceed,
}: TechnologySelectionProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const technologies = useMemo(() => {
    if (testType === 'aptitude') return aptitudeTopics;
    if (testType === 'hr') return hrTopics;
    if (testType === 'soft_skills') return softSkillsTopics;
    return roleTechnologies[selectedRole as keyof typeof roleTechnologies] || roleTechnologies.fullstack;
  }, [selectedRole, testType]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    technologies.forEach(t => cats.add(t.category));
    return Array.from(cats);
  }, [technologies]);

  const handleSelectAll = (category: string) => {
    const catTechs = technologies.filter(t => t.category === category).map(t => t.id);
    const existingSelected = selectedTechnologies.filter(id => !catTechs.includes(id));
    onSetSelectedTechnologies([...existingSelected, ...catTechs]);
  };

  const handleClearAll = (category: string) => {
    const catTechs = technologies.filter(t => t.category === category).map(t => t.id);
    onSetSelectedTechnologies(selectedTechnologies.filter(id => !catTechs.includes(id)));
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 120 + insets.bottom }
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {testType === 'technical' ? 'Tech Stack' : 
             testType === 'aptitude' ? 'Mental Ability' : 
             testType === 'hr' ? 'HR Preparation' : 'Human Skills'}
          </Text>
          <Text style={styles.subtitle}>
            {testType === 'technical' ? 'Select technologies to evaluate' : 'Pick focus areas for your session'}
          </Text>
        </View>

        {categories.map((category) => (
          <View key={category} style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Text style={[styles.categoryTitle, { color: colors.gray }]}>{category.toUpperCase()}</Text>
              <View style={styles.categoryActions}>
                <TouchableOpacity onPress={() => handleSelectAll(category)}>
                  <Text style={[styles.actionText, { color: colors.primary }]}>Select All</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            <View style={styles.chipsContainer}>
              {technologies
                .filter(t => t.category === category)
                .map(tech => {
                  const isSelected = selectedTechnologies.includes(tech.id);
                  return (
                    <TouchableOpacity
                      key={tech.id}
                      style={[
                        styles.chip,
                        { backgroundColor: colors.lightGray },
                        isSelected && { backgroundColor: 'rgba(23, 208, 140, 0.15)', borderColor: colors.primary, borderWidth: 1 }
                      ]}
                      onPress={() => onTechnologyToggle(tech.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.chipText,
                        { color: colors.text },
                        isSelected && { color: colors.primary, fontWeight: '800' }
                      ]}>
                        {tech.name}
                      </Text>
                      {isSelected && (
                        <MaterialCommunityIcons name="check" size={14} color={colors.primary} style={styles.chipCheck} />
                      )}
                    </TouchableOpacity>
                  );
                })}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Floating Action Button for Proceed */}
      <View style={[styles.footer, { paddingBottom: 30 + insets.bottom }]}>
        <TouchableOpacity
          style={[
            styles.proceedButton,
            { backgroundColor: colors.primary },
            selectedTechnologies.length === 0 && { opacity: 0.5 }
          ]}
          onPress={onProceed}
          disabled={selectedTechnologies.length === 0}
          activeOpacity={0.8}
        >
          <Text style={styles.proceedText}>Continue with {selectedTechnologies.length} Skill{selectedTechnologies.length !== 1 ? 's' : ''}</Text>
          <MaterialCommunityIcons name="arrow-right" size={24} color="#000000" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  header: {
    marginBottom: 24,
    marginTop: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  categorySection: {
    marginBottom: 32,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoryTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  categoryActions: {
    flexDirection: 'row',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipText: {
    fontSize: 15,
    fontWeight: '600',
  },
  chipCheck: {
    marginLeft: 8,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  proceedButton: {
    height: 64,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  proceedText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#000000',
    marginRight: 12,
  },
});
