import React, { useEffect, useState, Suspense, lazy, ComponentType } from 'react';
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
  useNavigate,
  useLocation,
  Outlet,
} from "react-router-dom";
import { AccessibilityProvider } from '@/contexts/AccessibilityContext';
import { AccessibilityPanel } from '@/components/accessibility/AccessibilityPanel';
import { GJUFloatingNav } from '@/components/gju/GJUFloatingNav';
import ScrollToTop from '@/components/ScrollToTop';
import { AutoReadWrapper } from '@/components/accessibility/AutoReadWrapper';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useIdleReady } from '@/lib/perf/whenIdle';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { SIMULATION_PAGES } from '@/components/admin-brain/simulationPages';
import BenchPage, { isBenchPath } from '@/features/bench';
import SafeBoundary from '@/components/common/SafeBoundary';
import { reloadIfNewBuild } from '@/lib/staleBuild';
import Index from './pages/Index';
import { useRecentTracker } from './features/student-home/useRecentTracker';

// Removed: UploadTextbooks, UploadJordanianContent, ManageJordanianContent
// Now using UploadedSourcesTab inside JordanianAssistant
import DamijAuthGuard from './components/damij/DamijAuthGuard';

// Universal sleek fallback for lazy loaded routes
const GlobalFallback = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center bg-transparent text-foreground font-sans" role="status">
    <div className="relative w-12 h-12 mb-3">
      <div className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      <div className="absolute inset-1.5 rounded-full border-2 border-brand-to/20 border-b-brand-to animate-[spin_1.2s_linear_infinite_reverse]" />
    </div>
    <div className="text-xs font-semibold text-muted-foreground animate-pulse">...جاري التحميل</div>
  </div>
);

const wrap = <P extends object>(Comp: React.LazyExoticComponent<ComponentType<P>>) => {
  const Wrapped: React.FC<P> = (props) => {
    const C = Comp as unknown as React.ComponentType<P>;
    return (
      <Suspense fallback={<GlobalFallback />}>
        <C {...props} />
      </Suspense>
    );
  };
  return Wrapped;
};

// ===== Code-split lazy loaded platform pages =====
const StudyScheduleCreator = wrap(lazy(() => import("./pages/StudyScheduleCreator")));
const Growth = wrap(lazy(() => import("./pages/Growth")));
const Challenges = wrap(lazy(() => import("./pages/Challenges")));
// not lazy: it is also the error screen, so it must not depend on loading another file
import NotFound from "./pages/NotFound";
const SectionHubPage = wrap(lazy(() => import("./pages/sections/SectionHubPage")));
const LabsPage = wrap(lazy(() => import("./features/labs/LabsPage")));
const HomeSectionPage = wrap(lazy(() => import("./pages/HomeSectionPage")));
const ForgettingCurve = wrap(lazy(() => import("./pages/ForgettingCurve")));
const SubjectHub = wrap(lazy(() => import("./features/subjects/SubjectHub")));
const IdeaCompetition = wrap(lazy(() => import("./pages/IdeaCompetition")));
const AnatomyMirror = wrap(lazy(() => import("./pages/AnatomyMirror")));
const FutureProjectsPage = wrap(lazy(() => import("./pages/sections/FutureProjectsPage")));
const TeamPage = wrap(lazy(() => import("./pages/team/TeamPage")));
const TerminalPage = wrap(lazy(() => import("./pages/terminal/TerminalPage")));
const Physics = wrap(lazy(() => import("./pages/Physics")));
const Chemistry = wrap(lazy(() => import("./pages/Chemistry")));
const Mathematics = wrap(lazy(() => import("./pages/Mathematics")));
const CalculatorPage = wrap(lazy(() => import("./pages/CalculatorPage")));
const GraphVisualizerPage = wrap(lazy(() => import("./pages/GraphVisualizerPage")));
const MathematiciansPage = wrap(lazy(() => import("./pages/MathematiciansPage")));
const MathAIAssistantPage = wrap(lazy(() => import("./pages/MathAIAssistantPage")));
const Biology = wrap(lazy(() => import("./pages/Biology")));
const SubjectPuzzles = wrap(lazy(() => import("./pages/SubjectPuzzles")));
const VisualLibrary = wrap(lazy(() => import("./pages/VisualLibrary")));
const VisualLibraryHome = wrap(lazy(() => import("./pages/VisualLibraryHome")));
const UploadImagePage = wrap(lazy(() => import("./pages/UploadImagePage")));
const ScientificJournal = wrap(lazy(() => import("./pages/ScientificJournal")));
const UploadJournalPage = wrap(lazy(() => import("./pages/UploadJournalPage")));
const TeacherAchievements = wrap(lazy(() => import("./pages/TeacherAchievements")));
const TeacherAchievementDetail = wrap(lazy(() => import("./pages/TeacherAchievementDetail")));
const StudyOrganization = wrap(lazy(() => import("./pages/StudyOrganization")));
const ChatRooms = wrap(lazy(() => import("./pages/ChatRooms")));
const Auth = wrap(lazy(() => import("./pages/Auth")));
const PlatformSSO = wrap(lazy(() => import("./pages/PlatformSSO")));
const FalakKnowledgeAI = wrap(lazy(() => import("./pages/FalakKnowledgeAI")));
const UserProfile = wrap(lazy(() => import("./pages/UserProfile")));
const Contact = wrap(lazy(() => import("./pages/Contact")));
const PuzzleDetails = wrap(lazy(() => import("./pages/PuzzleDetails")));
const EducationalVideos = wrap(lazy(() => import("./pages/EducationalVideos")));
const ScientificPlatforms = wrap(lazy(() => import("./pages/ScientificPlatforms")));
const LiteraryTools = wrap(lazy(() => import("./pages/LiteraryTools")));
const ScienceTools = wrap(lazy(() => import("./pages/ScienceTools")));
const LiteraryPlatforms = wrap(lazy(() => import("./pages/LiteraryPlatforms")));
const IslamicEducation = wrap(lazy(() => import("./pages/IslamicEducation")));
const HijriEventsExplorer = wrap(lazy(() => import("./pages/HijriEventsExplorer")));
const IslamicHistoricalEras = wrap(lazy(() => import("./pages/IslamicHistoricalEras")));
const BTEC = wrap(lazy(() => import("./pages/BTEC")));
const BTECInformationTechnology = wrap(lazy(() => import("./pages/BTECInformationTechnology")));
const BtecUnitPage = wrap(lazy(() => import("./features/btec/UnitPage")));
const BtecGradesPage = wrap(lazy(() => import("./features/btec/GradesPage")));
const BtecVerbsPage = wrap(lazy(() => import("./features/btec/VerbsPage")));
const BtecToolsPage = wrap(lazy(() => import("./features/btec-lab/ToolsPage")));
const BTECArt = wrap(lazy(() => import("./pages/BTECArt")));
const DamijIntro = wrap(lazy(() => import("./pages/projects/DamijIntro")));
const DadIntro = wrap(lazy(() => import("./pages/projects/DadIntro")));
const AboutPage = wrap(lazy(() => import("./pages/AboutPage")));
const TechCodingPlatform = wrap(lazy(() => import("./pages/TechCodingPlatform")));
const AIPlatformBuilderPro = wrap(lazy(() => import("./pages/AIPlatformBuilderPro")));
const Complaints = wrap(lazy(() => import("./pages/Complaints")));
const BTECStudentProjects = wrap(lazy(() => import("./components/btec/BTECStudentProjects")));
const CodeFixerSection = wrap(lazy(() => import("./components/btec/CodeFixerSection")));
const DevelopmentTipsSection = wrap(lazy(() => import("./components/btec/DevelopmentTipsSection")));
const BuildPlatformSection = wrap(lazy(() => import("./components/btec/BuildPlatformSection")));
const EnglishLanguage = wrap(lazy(() => import("./pages/EnglishLanguage")));
const BlackbodyRadiationSimulation = wrap(lazy(() => import("./pages/BlackbodyRadiationSimulation")));
const BuildAtomSimulation = wrap(lazy(() => import("./pages/BuildAtomSimulation")));
const LHCSimulation = wrap(lazy(() => import("./pages/LHCSimulation")));
const ElectromagneticWavesSimulation = wrap(lazy(() => import("./pages/ElectromagneticWavesSimulation")));
const NuclearReactionsSimulation = wrap(lazy(() => import("./pages/NuclearReactionsSimulation")));
const ChemicalReactionsSimulation = wrap(lazy(() => import("./pages/ChemicalReactionsSimulation")));
const FourierSeriesSimulation = wrap(lazy(() => import("./pages/FourierSeriesSimulation")));
const Function3DVisualization = wrap(lazy(() => import("./pages/Function3DVisualization")));
const OpticsLabSimulation = wrap(lazy(() => import("./pages/OpticsLabSimulation")));
const CircuitBuilderSimulation = wrap(lazy(() => import("./pages/CircuitBuilderSimulation")));
const CircuitBuilderAdvanced = wrap(lazy(() => import("./pages/CircuitBuilderAdvanced")));
const ProjectileMotion3D = wrap(lazy(() => import("./pages/ProjectileMotion3D")));
const SolarSystemSimulation = wrap(lazy(() => import("./pages/SolarSystemSimulation")));
const SolarSystem3D = wrap(lazy(() => import("./pages/SolarSystem3D")));
const GeneticsLabSimulation = wrap(lazy(() => import("./pages/GeneticsLabSimulation")));
const EcosystemSimulation = wrap(lazy(() => import("./pages/EcosystemSimulation")));
const ElectromagnetismLabSimulation = wrap(lazy(() => import("./pages/ElectromagnetismLabSimulation")));
const WavesAndSoundSimulation = wrap(lazy(() => import("./pages/WavesAndSoundSimulation")));
const StaticElectricitySimulation = wrap(lazy(() => import("./pages/StaticElectricitySimulation")));
const AdvancedAstronomySimulation = wrap(lazy(() => import("./pages/AdvancedAstronomySimulation")));
const QuantumMechanicsSimulation = wrap(lazy(() => import("./pages/QuantumMechanicsSimulation")));
const AnalyticalChemistrySimulation = wrap(lazy(() => import("./pages/AnalyticalChemistrySimulation")));
const ElectrochemistrySimulation = wrap(lazy(() => import("./pages/ElectrochemistrySimulation")));
const MolecularBiologySimulation = wrap(lazy(() => import("./pages/MolecularBiologySimulation")));
const HumanBodySimulation = wrap(lazy(() => import("./pages/HumanBodySimulation")));
const AdvancedNuclearSimulation = wrap(lazy(() => import("./pages/AdvancedNuclearSimulation")));
const DigitalElectronicsSimulation = wrap(lazy(() => import("./pages/DigitalElectronicsSimulation")));
const EarthSciencesSimulation = wrap(lazy(() => import("./pages/EarthSciencesSimulation")));
const PlateTectonicsSimulation = wrap(lazy(() => import("./pages/PlateTectonicsSimulation")));
const AdvancedOpticsSimulation = wrap(lazy(() => import("./pages/AdvancedOpticsSimulation")));
const MaterialsScienceSimulation = wrap(lazy(() => import("./pages/MaterialsScienceSimulation")));
const Thermodynamics3D = wrap(lazy(() => import("./pages/Thermodynamics3D")));
const RocketScience3D = wrap(lazy(() => import("./pages/RocketScience3D")));
const FluidMechanics3D = wrap(lazy(() => import("./pages/FluidMechanics3D")));
const CircularMotion3D = wrap(lazy(() => import("./pages/CircularMotion3D")));
const SpecialRelativitySimulation = wrap(lazy(() => import("./pages/SpecialRelativitySimulation")));
const InterferenceDiffractionSimulation = wrap(lazy(() => import("./pages/InterferenceDiffractionSimulation")));
const PlasmaPhysicsSimulation = wrap(lazy(() => import("./pages/PlasmaPhysicsSimulation")));
const ChemicalKineticsSimulation = wrap(lazy(() => import("./pages/ChemicalKineticsSimulation")));
const OrganicChemistrySimulation = wrap(lazy(() => import("./pages/OrganicChemistrySimulation")));
const StatesOfMatterSimulation = wrap(lazy(() => import("./pages/StatesOfMatterSimulation")));
const AcidsBasesSimulation = wrap(lazy(() => import("./pages/AcidsBasesSimulation")));
const NuclearApplicationsSimulation = wrap(lazy(() => import("./pages/NuclearApplicationsSimulation")));
const LivingCellSimulation = wrap(lazy(() => import("./pages/LivingCellSimulation")));
const CellDivisionSimulation = wrap(lazy(() => import("./pages/CellDivisionSimulation")));
const PhotosynthesisRespirationSimulation = wrap(lazy(() => import("./pages/PhotosynthesisRespirationSimulation")));
const ImmuneSystemSimulation = wrap(lazy(() => import("./pages/ImmuneSystemSimulation")));
const EvolutionSimulation = wrap(lazy(() => import("./pages/EvolutionSimulation")));
const SpatialGeometrySimulation = wrap(lazy(() => import("./pages/SpatialGeometrySimulation")));
const ProbabilitySimulation = wrap(lazy(() => import("./pages/ProbabilitySimulation")));
const RoboticsSimulation = wrap(lazy(() => import("./pages/RoboticsSimulation")));
const MechanicalEngineeringSimulation = wrap(lazy(() => import("./pages/MechanicalEngineeringSimulation")));
const PhotoelectricEffectSimulation = wrap(lazy(() => import("./pages/PhotoelectricEffectSimulation")));
const MillikanOilDropSimulation = wrap(lazy(() => import("./pages/MillikanOilDropSimulation")));
const BlackHoleSimulation = wrap(lazy(() => import("./pages/BlackHoleSimulation")));
const RutherfordScatteringSimulation = wrap(lazy(() => import("./pages/RutherfordScatteringSimulation")));
const ChemicalEquilibriumSimulation = wrap(lazy(() => import("./pages/ChemicalEquilibriumSimulation")));
const CrisprGeneEditingSimulation = wrap(lazy(() => import("./pages/CrisprGeneEditingSimulation")));
const XRayDiffractionSimulation = wrap(lazy(() => import("./pages/XRayDiffractionSimulation")));
const AerodynamicsWindTunnelSimulation = wrap(lazy(() => import("./pages/AerodynamicsWindTunnelSimulation")));
const SuperconductivitySimulation = wrap(lazy(() => import("./pages/SuperconductivitySimulation")));
const OrbitalMechanicsSimulation = wrap(lazy(() => import("./pages/OrbitalMechanicsSimulation")));
const LaserPhysicsSimulation = wrap(lazy(() => import("./pages/LaserPhysicsSimulation")));
const QuantumWaveInterferenceSimulation = wrap(lazy(() => import("./pages/QuantumWaveInterferenceSimulation")));
const EnergySkateParkSimulation = wrap(lazy(() => import("./pages/EnergySkateParkSimulation")));
const CircuitConstructionKitDcSimulation = wrap(lazy(() => import("./pages/CircuitConstructionKitDcSimulation")));
const MembraneTransportSimulation = wrap(lazy(() => import("./pages/MembraneTransportSimulation")));
const ModelsOfHydrogenAtomSimulation = wrap(lazy(() => import("./pages/ModelsOfHydrogenAtomSimulation")));
const InteractiveSimulationWorkbench = wrap(lazy(() => import("./pages/InteractiveSimulationWorkbench")));
const EnvironmentalSustainability = wrap(lazy(() => import("./pages/EnvironmentalSustainability")));
const CarbonCalculator = wrap(lazy(() => import("./pages/CarbonCalculator")));
const SchoolProjects = wrap(lazy(() => import("./pages/SchoolProjects")));
const HomeProjects = wrap(lazy(() => import("./pages/HomeProjects")));
const PersonalSustainabilityIndex = wrap(lazy(() => import("./pages/PersonalSustainabilityIndex")));
const PsychologicalGuide = wrap(lazy(() => import("./pages/PsychologicalGuide")));
const StudentProjects = wrap(lazy(() => import("./components/environmental/StudentProjects")));
const RecyclingProjectAdvisor = wrap(lazy(() => import("./pages/RecyclingProjectAdvisor")));
const EcoPredictDashboard = wrap(lazy(() => import("./pages/EcoPredictDashboard")));
const MedicalAssistant = wrap(lazy(() => import("./pages/MedicalAssistant")));
const AdministratorsTeachers = wrap(lazy(() => import("./pages/AdministratorsTeachers")));
const DrawingChallengeRoom = wrap(lazy(() => import("./pages/DrawingChallengeRoom")));
const BridgeHome = wrap(lazy(() => import("./pages/bridge/BridgeHome")));
const BridgeJoin = wrap(lazy(() => import("./pages/bridge/BridgeJoin")));
const BridgeSpace = wrap(lazy(() => import("./pages/bridge/BridgeSpace")));
const SuperAdminControlHub = wrap(lazy(() => import("./pages/admin/SuperAdminControlHub")));
const OmniMind = wrap(lazy(() => import("./pages/OmniMind")));
const OmniMindMaps = wrap(lazy(() => import("./pages/OmniMindMaps")));
const StudentCommunityForum = wrap(lazy(() => import("./pages/StudentCommunityForum")));
const EducationSection = wrap(lazy(() => import("./pages/EducationSection")));
const AIAssistantSection = wrap(lazy(() => import("./pages/AIAssistantSection")));
const JordanianAssistant = wrap(lazy(() => import("./pages/JordanianAssistant")));
const ConversationView = wrap(lazy(() => import("./pages/ConversationView")));
const SchoolMagazine = wrap(lazy(() => import("./pages/SchoolMagazine")));
const NewsDetail = wrap(lazy(() => import("./pages/NewsDetail")));
const MathematicsQuestionBank = wrap(lazy(() => import("./pages/MathematicsQuestionBank")));
const AIPlatformBuilder = wrap(lazy(() => import("./pages/AIPlatformBuilder")));
const PublishedProject = wrap(lazy(() => import("./pages/PublishedProject")));
const TenantSettings = wrap(lazy(() => import("./pages/TenantSettings")));
const PlatformDocumentation = wrap(lazy(() => import("./pages/PlatformDocumentation")));
const PrivacyAndTerms = wrap(lazy(() => import("./pages/PrivacyAndTerms")));
const InstitutionalPartnerships = wrap(lazy(() => import("./pages/InstitutionalPartnerships")));
const PlatformSecurityReport = wrap(lazy(() => import("./pages/PlatformSecurityReport")));
const SpacedRepetitionSystem = wrap(lazy(() => import("./pages/SpacedRepetitionSystem")));
const AIImageGenerator = wrap(lazy(() => import("./pages/AIImageGenerator")));
const SignLanguagePage = wrap(lazy(() => import("./pages/SignLanguagePage")));
const SignCorpusRecorder = wrap(lazy(() => import("./pages/SignCorpusRecorder")));
const AIConceptMindmapStudioPage = wrap(lazy(() => import("./pages/AIConceptMindmapStudioPage")));
const LiveInteractiveExam = wrap(lazy(() => import("./pages/LiveInteractiveExam")));
const ExamCreator = wrap(lazy(() => import("./pages/ExamCreator")));
const OnlineExam = wrap(lazy(() => import("./pages/OnlineExam")));
const JoinExam = wrap(lazy(() => import("./pages/JoinExam")));
const ExamAgent = wrap(lazy(() => import("./pages/ExamAgent")));
const ApiKeysDeveloperPortal = wrap(lazy(() => import("./pages/ApiKeysDeveloperPortal")));
const SmartCitySection = wrap(lazy(() => import("./pages/SmartCitySection")));
const AIArchitecturalDesign = wrap(lazy(() => import("./pages/AIArchitecturalDesign")));
const RoboticConstruction = wrap(lazy(() => import("./pages/RoboticConstruction")));
const AIInteriorDesign = wrap(lazy(() => import("./pages/AIInteriorDesign")));
const GJUCompetition = wrap(lazy(() => import("./pages/GJUCompetition")));
const FacePayAI = wrap(lazy(() => import("./pages/FacePayAI")));
const AIFutureStore = wrap(lazy(() => import("./pages/AIFutureStore")));
const RoboticsGenerator = wrap(lazy(() => import("./pages/RoboticsGenerator")));
const RoboticsSection = wrap(lazy(() => import("./pages/RoboticsSection")));
const RoboticsHub = wrap(lazy(() => import("./pages/RoboticsHub")));
const JordanDigitalTwin = wrap(lazy(() => import("./pages/JordanDigitalTwin")));
const CancerDetection = wrap(lazy(() => import("./pages/CancerDetection")));

// ===== Damij: lazy-loaded =====
const DamijLayout = wrap(lazy(() => import('./pages/damij/DamijLayout')));
const DamijLanding = wrap(lazy(() => import('./pages/damij/DamijLanding')));
const DamijLandingStandalone = wrap(lazy(() => import('./pages/damij/DamijLandingStandalone')));
const DamijDocs = wrap(lazy(() => import('./pages/damij/DamijDocs')));
const DamijDoctorSurvey = wrap(lazy(() => import('./pages/damij/DamijDoctorSurvey')));
const DamijResults = wrap(lazy(() => import('./pages/damij/DamijResults')));
const DamijAuth = wrap(lazy(() => import('./pages/damij/auth/DamijAuth')));
const DamijResetPassword = wrap(lazy(() => import('./pages/damij/auth/DamijResetPassword')));
const BrailleHome = wrap(lazy(() => import('./pages/damij/braille/BrailleHome')));
const BrailleToText = wrap(lazy(() => import('./pages/damij/braille/BrailleToText')));
const BrailleLearn = wrap(lazy(() => import('./pages/damij/braille/BrailleLearn')));
const UniversalBrailleConverter = wrap(lazy(() => import('./pages/damij/braille/UniversalBrailleConverter')));
const TactileGraphics = wrap(lazy(() => import('./pages/damij/braille/TactileGraphics')));
const InteractiveBrailleLearn = wrap(lazy(() => import('./pages/damij/braille/InteractiveBrailleLearn')));
const BlindEyeHome = wrap(lazy(() => import('./pages/damij/blind-eye/BlindEyeHome')));
const BlindEyeNavigator = wrap(lazy(() => import('./pages/damij/blind-eye/BlindEyeNavigator')));
const BlindEyeSettings = wrap(lazy(() => import('./pages/damij/blind-eye/BlindEyeSettings')));
const BlindEyeOnboarding = wrap(lazy(() => import('./pages/damij/blind-eye/BlindEyeOnboarding')));
const AutismLayout = wrap(lazy(() => import('./pages/damij/autism/AutismLayout')));
const AutismHome = wrap(lazy(() => import('./pages/damij/autism/AutismHome')));
const AutismDiagnosis = wrap(lazy(() => import('./pages/damij/autism/AutismDiagnosis')));
const AutismTherapy = wrap(lazy(() => import('./pages/damij/autism/AutismTherapy')));
const AutismTherapyPlan = wrap(lazy(() => import('./pages/damij/autism/AutismTherapyPlan')));
const AutismGamePlayer = wrap(lazy(() => import('./pages/damij/autism/AutismGamePlayer')));
const AutismProfile = wrap(lazy(() => import('./pages/damij/autism/AutismProfile')));
const AutismProgramSetup = wrap(lazy(() => import('./pages/damij/autism/AutismProgramSetup')));
const AutismProgramCalendar = wrap(lazy(() => import('./pages/damij/autism/AutismProgramCalendar')));
const AutismDayView = wrap(lazy(() => import('./pages/damij/autism/AutismDayView')));
const AutismChildPage = wrap(lazy(() => import('./pages/damij/autism/AutismChildPage')));
const AutismProgressDashboard = wrap(lazy(() => import('./pages/damij/autism/AutismProgressDashboard')));
const ADHDHome = wrap(lazy(() => import('./pages/damij/adhd/ADHDHome')));
const ADHDScreening = wrap(lazy(() => import('./pages/damij/adhd/ADHDScreening')));
const ADHDTraining = wrap(lazy(() => import('./pages/damij/adhd/ADHDTraining')));
const ADHDInstrumentRunner = wrap(lazy(() => import('./pages/damij/adhd/ADHDInstrumentRunner')));
const ADHDScreeningReport = wrap(lazy(() => import('./pages/damij/adhd/ADHDScreeningReport')));
const ADHDAssessmentHub = wrap(lazy(() => import('./pages/damij/adhd/ADHDAssessmentHub')));
const ADHDCPTTask = wrap(lazy(() => import('./pages/damij/adhd/ADHDCPTTask')));
const ADHDNBackTask = wrap(lazy(() => import('./pages/damij/adhd/ADHDNBackTask')));
const ADHDStroopTask = wrap(lazy(() => import('./pages/damij/adhd/ADHDStroopTask')));
const ADHDGoNoGoTask = wrap(lazy(() => import('./pages/damij/adhd/ADHDGoNoGoTask')));
const ADHDTrainingHub = wrap(lazy(() => import('./pages/damij/adhd/ADHDTrainingHub')));
const ADHDFocusBuilder = wrap(lazy(() => import('./pages/damij/adhd/ADHDFocusBuilder')));
const ADHDInterventions = wrap(lazy(() => import('./pages/damij/adhd/ADHDInterventions')));
const ADHDDashboard = wrap(lazy(() => import('./pages/damij/adhd/ADHDDashboard')));
const ADHDResources = wrap(lazy(() => import('./pages/damij/adhd/ADHDResources')));
const ADHDGamesHub = wrap(lazy(() => import('./pages/damij/adhd/ADHDGamesHub')));
const ADHDGamePlay = wrap(lazy(() => import('./pages/damij/adhd/ADHDGamePlay')));
const ADHDDiagnosticReport = wrap(lazy(() => import('./pages/damij/adhd/ADHDDiagnosticReport')));
const ADHDProgramSetup = wrap(lazy(() => import('./pages/damij/adhd/ADHDProgramSetup')));
const ADHDProgramCalendar = wrap(lazy(() => import('./pages/damij/adhd/ADHDProgramCalendar')));
const ADHDProgramDay = wrap(lazy(() => import('./pages/damij/adhd/ADHDProgramDay')));
const ADHDMonthlyTracker = wrap(lazy(() => import('./pages/damij/adhd/ADHDMonthlyTracker')));
const DamijDashboard = wrap(lazy(() => import('./pages/damij/dashboard/DamijDashboard')));
const SignHome = wrap(lazy(() => import('./pages/damij/sign/SignHome')));
const SignTranslator = wrap(lazy(() => import('./pages/damij/sign/SignTranslator')));
const YouTubeSignTranslator = wrap(lazy(() => import('./pages/damij/sign/YouTubeSignTranslator')));
const SignDictionaryAdmin = wrap(lazy(() => import('./pages/damij/sign/SignDictionaryAdmin')));
const SignVocabOverridesAdmin = wrap(lazy(() => import('./pages/damij/sign/SignVocabOverridesAdmin')));
const SensoryHome = wrap(lazy(() => import('./pages/damij/sensory/SensoryHome')));
const SensoryUpload = wrap(lazy(() => import('./pages/damij/sensory/SensoryUpload')));
const SensoryOutput = wrap(lazy(() => import('./pages/damij/sensory/SensoryOutput')));
const SensoryProfileSetup = wrap(lazy(() => import('./pages/damij/sensory/SensoryProfileSetup')));
const SensoryImageTactile = wrap(lazy(() => import('./pages/damij/sensory/SensoryImageTactile')));
const SensoryInteractionLog = wrap(lazy(() => import('./pages/damij/sensory/SensoryInteractionLog')));
const SensoryHapticSettings = wrap(lazy(() => import('./pages/damij/sensory/SensoryHapticSettings')));
const SensoryUnifiedComm = wrap(lazy(() => import('./pages/damij/sensory/SensoryUnifiedComm')));
const SensoryTriSense = wrap(lazy(() => import('./pages/damij/sensory/SensoryTriSense')));
const SensoryAdaptiveUI = wrap(lazy(() => import('./pages/damij/sensory/SensoryAdaptiveUI')));
const ClinicalHome = wrap(lazy(() => import('./pages/damij/clinical/ClinicalHome')));
const ClinicalCases = wrap(lazy(() => import('./pages/damij/clinical/ClinicalCases')));
const ClinicalLab = wrap(lazy(() => import('./pages/damij/clinical/ClinicalLab')));
const ClinicalFreeExperiment = wrap(lazy(() => import('./pages/damij/clinical/ClinicalFreeExperiment')));
const ClinicalReports = wrap(lazy(() => import('./pages/damij/clinical/ClinicalReports')));
const ClinicalCaseDetail = wrap(lazy(() => import('./pages/damij/clinical/ClinicalCaseDetail')));
const ClinicalLabSession = wrap(lazy(() => import('./pages/damij/clinical/ClinicalLabSession')));
const ClinicalReport = wrap(lazy(() => import('./pages/damij/clinical/ClinicalReport')));
const ClinicalDashboard = wrap(lazy(() => import('./pages/damij/clinical/ClinicalDashboard')));
const ClinicalCompare = wrap(lazy(() => import('./pages/damij/clinical/ClinicalCompare')));
const ClinicalPortfolio = wrap(lazy(() => import('./pages/damij/clinical/ClinicalPortfolio')));
const ClinicalPublicReport = wrap(lazy(() => import('./pages/damij/clinical/ClinicalPublicReport')));
const SourcesLibrary = wrap(lazy(() => import('./pages/damij/sources/SourcesLibrary')));

// Lazy-init sensory tracking only when a damij route is opened (and only in the browser)
if (typeof window !== 'undefined') {
  const initDamijSideEffects = () => {
    const onDamij = (window.location.pathname || '').toLowerCase().startsWith('/damij')
      || /(^|\.)damij-jo\.life$/i.test(window.location.hostname);
    if (!onDamij) return;
    import('./pages/damij/sensory/interactionLog')
      .then(m => { try { m.installInteractionTracking(); } catch {} })
      .catch(() => {});
    import('./pages/damij/sensory/adaptiveUI')
      .then(m => { try { m.initAdaptiveUI(); } catch {} })
      .catch(() => {});
  };
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(initDamijSideEffects, { timeout: 2000 });
  } else {
    setTimeout(initDamijSideEffects, 800);
  }
}
// admin-only central AI orb (renders nothing unless is_platform_admin); lazy so it never delays first paint
const AdminBrainOrb = lazy(() => import('./components/admin-brain/AdminBrainOrb'));
const GlobalSearch = lazy(() => import('./components/layout/GlobalSearch'));
const MobileBottomNav = lazy(() => import('./components/layout/MobileBottomNav'));
// the floating guide (1600 lines + motion) is not needed for first paint: load it once the browser is idle
const PlatformGuideAssistant = lazy(() => import('@/components/PlatformGuideAssistant'));
const IdlePlatformGuideAssistant = () => {
  const ready = useIdleReady();
  return ready ? <Suspense fallback={null}><PlatformGuideAssistant /></Suspense> : null;
};
import './App.css';

// Root layout component that includes the PlatformGuideAssistant, WelcomeGuide, and AccessibilityPanel
// The 3D labs are drawn for a dark background; in the light theme they keep their dark design
// (the catalogue pages that list them follow the user's theme).
const LAB_HUBS = new Set(['/scientific-simulations', '/scientific-simulations-hub', '/experiments-section', '/experiments', '/simulations']);
const LAB_PATHS = new Set(SIMULATION_PAGES.map((p) => p.path.toLowerCase()).filter((p) => !LAB_HUBS.has(p)));
// experiments rebuilt on the new bench follow the visitor's own theme
const isLabRoute = (path: string) => path.startsWith('/simulation/') || LAB_PATHS.has(path.replace(/\/+$/, ''));

const RootLayout = () => {
  const location = useLocation();
  const path = (location.pathname || '').toLowerCase();
  const { setForcedTheme } = useTheme();
  const lab = isLabRoute(path);
  // Blind Eye is drawn white on black for people with low vision: the light theme hid its words
  const bench = isBenchPath(path);
  const alwaysDark = (lab && !bench) || path.startsWith('/damij/blind-eye');
  // a new release came out while this page was open: switch pages with a full load to pick it up
  useEffect(() => { reloadIfNewBuild(); }, [location.pathname]);
  useRecentTracker(location.pathname);
  useEffect(() => {
    setForcedTheme(alwaysDark ? 'dark' : null);
  }, [alwaysDark, setForcedTheme]);
  const isDamijRoute = path.startsWith('/damij');
  const isGJURoute = path.startsWith('/gju') || path === '/gju-competition';
  const isIsolatedRoute = isGJURoute || isDamijRoute;
  const isGJUMode =
    isIsolatedRoute ||
    (typeof window !== 'undefined' && sessionStorage.getItem('gju_mode') === 'true');
  return (
    <AutoReadWrapper>
      <ScrollToTop />
      <Outlet />
      {!isGJUMode && !bench && <SafeBoundary name="PlatformGuideAssistant"><IdlePlatformGuideAssistant /></SafeBoundary>}
      {!isGJUMode && <SafeBoundary name="AccessibilityPanel"><AccessibilityPanel /></SafeBoundary>}
      <SafeBoundary name="AdminBrainOrb"><Suspense fallback={null}><AdminBrainOrb /></Suspense></SafeBoundary>
      {isGJUMode && !isDamijRoute && <SafeBoundary name="GJUFloatingNav"><GJUFloatingNav /></SafeBoundary>}
      {!isGJUMode && <SafeBoundary name="GlobalSearch"><Suspense fallback={null}><GlobalSearch /></Suspense></SafeBoundary>}
      {!isGJUMode && !lab && !/^\/(admin|super-admin|terminal|auth|team)/.test(path) && (
        <SafeBoundary name="MobileBottomNav"><Suspense fallback={null}><MobileBottomNav /></Suspense></SafeBoundary>
      )}
    </AutoReadWrapper>
  );
};

// Authentication guard component that redirects to login if not authenticated
const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    let isMounted = true;

    const checkAuth = async () => {
      try {
        const result = await Promise.race([
          supabase.auth.getSession(),
          new Promise<{ data: { session: null }; error: null }>((resolve) =>
            setTimeout(() => resolve({ data: { session: null }, error: null }), 3000)
          ),
        ]);
        if (!isMounted) return;

        const session = result?.data?.session;
        setIsAuthenticated(!!session);
        if (!session) {
          toast({
            title: "تسجيل دخول مطلوب",
            description: "يرجى تسجيل الدخول للوصول إلى هذه الصفحة",
            variant: "destructive",
          });
          navigate(`/auth?returnUrl=${encodeURIComponent(location.pathname)}`, { replace: true });
        }
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (isMounted) {
        setIsAuthenticated(!!session);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, location.pathname]);

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="animate-spin h-10 w-10 border-4 border-primary rounded-full border-t-transparent"></div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : null;
};

// Separate component that doesn't require authentication
const PublicRoute = ({ children }) => {
  return children;
};

// Create routes with proper authentication guards and root layout
const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <NotFound />,
    children: [
      {
        index: true,
        element: (typeof window !== 'undefined' && /(^|\.)damij-jo\.life$/i.test(window.location.hostname))
          ? <DamijLandingStandalone />
          : <PublicRoute><Index /></PublicRoute>,
      },
      {
        path: 'autism/c/:token',
        element: <AutismChildPage />,
      },
      {
        path: 'learn',
        element: <PublicRoute><SectionHubPage sectionId="learn" /></PublicRoute>,
      },
      {
        path: 'exams',
        element: <PublicRoute><SectionHubPage sectionId="exams" /></PublicRoute>,
      },
      {
        path: 'idea-competition',
        element: <PublicRoute><IdeaCompetition /></PublicRoute>,
      },
      {
        path: 'labs',
        element: <PublicRoute><LabsPage /></PublicRoute>,
      },
      {
        path: 'subjects/:subject?/:grade?',
        element: <PublicRoute><SubjectHub /></PublicRoute>,
      },
      {
        path: 'tools',
        element: <Navigate to="/organize" replace />,
      },
      {
        path: 'organize',
        element: <PublicRoute><HomeSectionPage sectionId="organize" /></PublicRoute>,
      },
      {
        path: 'connect',
        element: <PublicRoute><HomeSectionPage sectionId="bridge" /></PublicRoute>,
      },
      {
        path: 'ai',
        element: <PublicRoute><HomeSectionPage sectionId="ai" /></PublicRoute>,
      },
      {
        path: 'forgetting-curve',
        element: <PublicRoute><ForgettingCurve /></PublicRoute>,
      },
      {
        path: 'school',
        element: <PublicRoute><SectionHubPage sectionId="school" /></PublicRoute>,
      },
      {
        path: 'future-projects',
        element: <PublicRoute><FutureProjectsPage /></PublicRoute>,
      },
      {
        path: 'team',
        element: <TeamPage />,
      },
      {
        path: 'terminal',
        element: <TerminalPage />,
      },
      {
        path: 'auth',
        element: <PublicRoute><Auth /></PublicRoute>,
      },
      {
        // one login for the connected platforms: signs in here, returns to the platform with a token
        path: 'sso',
        element: <PublicRoute><PlatformSSO /></PublicRoute>,
      },
      {
        path: 'scientific-platforms',
        element: <PublicRoute><ScientificPlatforms /></PublicRoute>,
      },
      {
        path: 'science-tools/:toolId?',
        element: <PublicRoute><ScienceTools /></PublicRoute>,
      },
      {
        path: 'literary-platforms',
        element: <PublicRoute><LiteraryPlatforms /></PublicRoute>,
      },
      {
        path: 'english-tools/:toolId?',
        element: <PublicRoute><LiteraryTools subject="english" /></PublicRoute>,
      },
      {
        path: 'islamic-tools/:toolId?',
        element: <PublicRoute><LiteraryTools subject="islamic" /></PublicRoute>,
      },
      {
        path: 'islamic-education',
        element: <PublicRoute><IslamicEducation /></PublicRoute>,
      },
      {
        path: 'islamic-education/hijri-events',
        element: <PublicRoute><HijriEventsExplorer /></PublicRoute>,
      },
      {
        path: 'islamic-education/historical-eras',
        element: <PublicRoute><IslamicHistoricalEras /></PublicRoute>,
      },
      
      
      
      
      {
        path: 'btec',
        element: <PublicRoute><BTEC /></PublicRoute>,
      },
      {
        path: 'btec-tracks',
        element: <PublicRoute><BTEC /></PublicRoute>,
      },
      {
        path: 'btec-section',
        element: <Navigate to="/btec" replace />,
      },
      {
        path: 'btec-it',
        element: <PublicRoute><BTECInformationTechnology /></PublicRoute>,
      },
      {
        path: 'tech-coding',
        element: <PublicRoute><TechCodingPlatform /></PublicRoute>,
      },
      {
        path: 'btec/information-technology',
        element: <PublicRoute><BTECInformationTechnology /></PublicRoute>,
      },
      {
        path: 'btec/art',
        element: <PublicRoute><BTECArt /></PublicRoute>,
      },
      {
        path: 'projects/damij',
        element: <PublicRoute><DamijIntro /></PublicRoute>,
      },
      {
        path: 'projects/dad',
        element: <PublicRoute><DadIntro /></PublicRoute>,
      },
      {
        path: 'about',
        element: <PublicRoute><AboutPage /></PublicRoute>,
      },
      {
        path: 'btec/it/units/:unitId',
        element: <PublicRoute><BtecUnitPage /></PublicRoute>,
      },
      {
        path: 'btec/it/tools/:toolId?',
        element: <PublicRoute><BtecToolsPage track="it" /></PublicRoute>,
      },
      {
        path: 'btec/art/tools/:toolId?',
        element: <PublicRoute><BtecToolsPage track="art" /></PublicRoute>,
      },
      {
        path: 'btec/it/grades',
        element: <PublicRoute><BtecGradesPage /></PublicRoute>,
      },
      {
        path: 'btec/it/verbs',
        element: <PublicRoute><BtecVerbsPage /></PublicRoute>,
      },
      {
        path: 'btec/it/programming',
        element: <PublicRoute><TechCodingPlatform /></PublicRoute>,
      },
      {
        path: 'ai-platform-builder',
        element: <PublicRoute><AIPlatformBuilderPro /></PublicRoute>,
      },
      {
        path: 'btec/it/student-projects',
        element: <PublicRoute><BTECStudentProjects /></PublicRoute>,
      },
      {
        path: 'btec/it/code-fixer',
        element: <PublicRoute><CodeFixerSection /></PublicRoute>,
      },
      {
        path: 'btec/it/dev-tips',
        element: <PublicRoute><DevelopmentTipsSection /></PublicRoute>,
      },
      {
        path: 'btec/it/build-platform',
        element: <PublicRoute><BuildPlatformSection /></PublicRoute>,
      },
      {
        path: 'english-language',
        element: <AuthGuard><EnglishLanguage /></AuthGuard>,
      },
      {
        path: 'physics',
        element: <AuthGuard><Physics /></AuthGuard>,
      },
      {
        path: 'chemistry',
        element: <AuthGuard><Chemistry /></AuthGuard>,
      },
      {
        path: 'mathematics',
        element: <AuthGuard><Mathematics /></AuthGuard>,
      },
      {
        path: 'math',
        element: <AuthGuard><Mathematics /></AuthGuard>,
      },
      {
        path: 'mathematics/calculator',
        element: <AuthGuard><CalculatorPage /></AuthGuard>,
      },
      {
        path: 'mathematics/graph-visualizer',
        element: <AuthGuard><GraphVisualizerPage /></AuthGuard>,
      },
      {
        path: 'mathematics/mathematicians',
        element: <AuthGuard><MathematiciansPage /></AuthGuard>,
      },
      {
        path: 'mathematics/ai-assistant',
        element: <AuthGuard><MathAIAssistantPage /></AuthGuard>,
      },
      {
        path: 'mathematics/question-bank',
        element: <AuthGuard><MathematicsQuestionBank /></AuthGuard>,
      },
      {
        path: 'biology',
        element: <AuthGuard><Biology /></AuthGuard>,
      },
      {
        path: 'subject-puzzles',
        element: <AuthGuard><SubjectPuzzles /></AuthGuard>,
      },
      {
        path: 'exam-scanner',
        element: <Navigate to="/exam-creator" replace />,
      },
      {
        path: 'exam-creator',
        element: <AuthGuard><ExamCreator /></AuthGuard>,
      },
      {
        // الصفحة القديمة كانت تولّد أسئلة بقوالب جاهزة لا بذكاء اصطناعي؛ أُعيد توجيه مساريها للنظام الجديد
        path: 'exam-generator',
        element: <Navigate to="/exam-creator" replace />,
      },
      {
        path: 'exam-studio',
        element: <Navigate to="/exam-creator" replace />,
      },
      {
        path: 'exam-generator-legacy',
        element: <Navigate to="/exam-creator" replace />,
      },
      {
        path: 'agent/:token',
        element: <AuthGuard><ExamAgent /></AuthGuard>,
      },
      {
        path: 'exam/:token',
        element: <PublicRoute><OnlineExam /></PublicRoute>,
      },
      {
        path: 'join',
        element: <PublicRoute><JoinExam /></PublicRoute>,
      },
      {
        path: 'live-exam/:examId',
        element: <PublicRoute><LiveInteractiveExam /></PublicRoute>,
      },
      {
        path: 'api-keys',
        element: <PublicRoute><ApiKeysDeveloperPortal /></PublicRoute>,
      },
      {
        path: 'developer-api',
        element: <PublicRoute><ApiKeysDeveloperPortal /></PublicRoute>,
      },
      {
        path: 'puzzle/:puzzleId',
        element: <AuthGuard><PuzzleDetails /></AuthGuard>,
      },
      {
        path: 'visual-library',
        element: <PublicRoute><VisualLibraryHome /></PublicRoute>,
      },
      {
        path: 'visual-library/explore',
        element: <PublicRoute><VisualLibrary /></PublicRoute>,
      },
      {
        path: 'upload-image',
        element: <AuthGuard><UploadImagePage /></AuthGuard>,
      },
      {
        path: 'scientific-journal',
        element: <PublicRoute><ScientificJournal /></PublicRoute>,
      },
      {
        path: 'research',
        element: <Navigate to="/scientific-journal" replace />,
      },
      {
        path: 'scientific-research',
        element: <PublicRoute><ScientificJournal /></PublicRoute>,
      },
      {
        path: 'papers',
        element: <Navigate to="/scientific-journal" replace />,
      },
      {
        path: 'magazine',
        element: <PublicRoute><ScientificJournal /></PublicRoute>,
      },
      {
        path: 'upload-journal',
        element: <AuthGuard><UploadJournalPage /></AuthGuard>,
      },
      {
        path: 'study-organization',
        element: <AuthGuard><StudyOrganization /></AuthGuard>,
      },
      {
        path: 'teacher-achievements',
        element: <PublicRoute><TeacherAchievements /></PublicRoute>,
      },
      {
        path: 'teacher-achievements/:slug',
        element: <PublicRoute><TeacherAchievementDetail /></PublicRoute>,
      },
      {
        path: 'spaced-repetition',
        element: <PublicRoute><SpacedRepetitionSystem /></PublicRoute>,
      },
      {
        path: 'ai-image-generator',
        element: <PublicRoute><AIImageGenerator /></PublicRoute>,
      },
      {
        path: 'lesson-mindmap-studio',
        element: <PublicRoute><AIConceptMindmapStudioPage /></PublicRoute>,
      },
      {
        path: 'interactive-lesson-deck',
        element: <PublicRoute><AIConceptMindmapStudioPage /></PublicRoute>,
      },
      {
        path: 'chat-rooms',
        element: <Navigate to="/school" replace />,
      },
      {
        path: 'community',
        element: <PublicRoute><StudentCommunityForum /></PublicRoute>,
      },
      {
        path: 'forum',
        element: <Navigate to="/community" replace />,
      },
      {
        path: 'student-community-forum',
        element: <PublicRoute><StudentCommunityForum /></PublicRoute>,
      },
      {
        path: 'math-puzzles',
        element: <Navigate to={`/subject-puzzles?subject=${encodeURIComponent('الرياضيات')}`} replace />,
      },
      {
        path: 'profile',
        element: <AuthGuard><UserProfile /></AuthGuard>,
      },
      {
        path: 'contact',
        element: <PublicRoute><Contact /></PublicRoute>,
      },
      {
        path: 'privacy',
        element: <PublicRoute><PrivacyAndTerms /></PublicRoute>,
      },
      {
        path: 'terms',
        element: <Navigate to="/privacy" replace />,
      },
      {
        path: 'complaints',
        element: <PublicRoute><Complaints /></PublicRoute>,
      },
      {
        path: 'educational-videos',
        element: <AuthGuard><EducationalVideos /></AuthGuard>,
      },
      {
        path: 'scientific-simulations',
        element: <Navigate to="/labs" replace />,
      },
      {
        path: 'scientific-simulations-hub',
        element: <Navigate to="/labs" replace />,
      },
      {
        path: 'anatomy-mirror',
        element: <PublicRoute><AnatomyMirror /></PublicRoute>,
      },
      {
        path: 'experiments-section',
        element: <Navigate to="/labs" replace />,
      },
      {
        path: 'experiments',
        element: <Navigate to="/labs" replace />,
      },
      {
        path: 'simulations',
        element: <Navigate to="/labs" replace />,
      },
      {
        path: 'simulation/blackbody-radiation',
        element: <PublicRoute><BenchPage id="blackbody-radiation" /></PublicRoute>,
      },
      {
        path: 'simulation/build-atom',
        element: <PublicRoute><BenchPage id="build-atom" /></PublicRoute>,
      },
      {
        path: 'lhc-simulation',
        element: <PublicRoute><BenchPage id="lhc-simulation" /></PublicRoute>,
      },
      {
        path: 'electromagnetic-waves',
        element: <PublicRoute><BenchPage id="electromagnetic-waves" /></PublicRoute>,
      },
      {
        path: 'nuclear-reactions',
        element: <PublicRoute><BenchPage id="nuclear-reactions" /></PublicRoute>,
      },
      {
        path: 'chemical-reactions',
        element: <PublicRoute><BenchPage id="chemical-reactions" /></PublicRoute>,
      },
      {
        path: 'fourier-series',
        element: <PublicRoute><BenchPage id="fourier-series" /></PublicRoute>,
      },
      {
        path: '3d-function-visualizer',
        element: <PublicRoute><BenchPage id="3d-function-visualizer" /></PublicRoute>,
      },
      {
        path: 'simulation/optics-lab',
        element: <PublicRoute><BenchPage id="optics-lab" /></PublicRoute>,
      },
      {
        path: 'simulation/circuit-builder',
        element: <PublicRoute><BenchPage id="circuit-builder" /></PublicRoute>,
      },
      {
        path: 'simulation/circuit-builder-advanced',
        element: <PublicRoute><BenchPage id="circuit-builder" /></PublicRoute>,
      },
      {
        path: 'simulation/projectile-motion',
        element: <PublicRoute><BenchPage id="projectile-motion" /></PublicRoute>,
      },
      {
        path: 'simulation/projectile-motion-classic',
        element: <Navigate to="/simulation/projectile-motion" replace />,
      },


      {
        path: 'simulation/solar-system',
        element: <PublicRoute><BenchPage id="solar-system" /></PublicRoute>,
      },
      {
        path: 'simulation/solar-system-3d',
        element: <PublicRoute><BenchPage id="solar-system" /></PublicRoute>,
      },
      {
        path: 'simulation/genetics-lab',
        element: <PublicRoute><BenchPage id="genetics-lab" /></PublicRoute>,
      },
      {
        path: 'simulation/ecosystem',
        element: <PublicRoute><BenchPage id="ecosystem" /></PublicRoute>,
      },
      {
        path: 'simulation/electromagnetism',
        element: <PublicRoute><BenchPage id="electromagnetism" /></PublicRoute>,
      },
      {
        path: 'simulation/waves-sound',
        element: <PublicRoute><BenchPage id="waves-sound" /></PublicRoute>,
      },
      {
        path: 'simulation/static-electricity',
        element: <PublicRoute><BenchPage id="static-electricity" /></PublicRoute>,
      },
      {
        path: 'simulation/advanced-astronomy',
        element: <PublicRoute><BenchPage id="advanced-astronomy" /></PublicRoute>,
      },
      {
        path: 'simulation/quantum-mechanics',
        element: <PublicRoute><BenchPage id="quantum-mechanics" /></PublicRoute>,
      },
      {
        path: 'simulation/analytical-chemistry',
        element: <PublicRoute><BenchPage id="analytical-chemistry" /></PublicRoute>,
      },
      {
        path: 'simulation/electrochemistry',
        element: <PublicRoute><BenchPage id="electrochemistry" /></PublicRoute>,
      },
      {
        path: 'simulation/molecular-biology',
        element: <PublicRoute><BenchPage id="molecular-biology" /></PublicRoute>,
      },
      {
        path: 'simulation/human-body',
        element: <PublicRoute><BenchPage id="human-body" /></PublicRoute>,
      },
      {
        path: 'simulation/advanced-nuclear',
        element: <PublicRoute><BenchPage id="advanced-nuclear" /></PublicRoute>,
      },
      {
        path: 'simulation/digital-electronics',
        element: <PublicRoute><BenchPage id="digital-electronics" /></PublicRoute>,
      },
      {
        path: 'simulation/earth-sciences',
        element: <PublicRoute><BenchPage id="earth-sciences" /></PublicRoute>,
      },
      {
        path: 'simulation/plate-tectonics',
        element: <PublicRoute><BenchPage id="plate-tectonics" /></PublicRoute>,
      },
      {
        path: 'plate-tectonics',
        element: <PublicRoute><BenchPage id="plate-tectonics" /></PublicRoute>,
      },
      {
        path: 'simulation/rocket-science',
        element: <PublicRoute><BenchPage id="rocket-science" /></PublicRoute>,
      },
      {
        path: 'simulation/rocket-science-classic',
        element: <Navigate to="/simulation/rocket-science" replace />,
      },
      {
        path: 'simulation/advanced-optics',
        element: <PublicRoute><BenchPage id="advanced-optics" /></PublicRoute>,
      },
      {
        path: 'simulation/materials-science',
        element: <PublicRoute><BenchPage id="materials-science" /></PublicRoute>,
      },
      {
        path: 'simulation/thermodynamics',
        element: <PublicRoute><BenchPage id="thermodynamics" /></PublicRoute>,
      },
      {
        path: 'simulation/thermodynamics-classic',
        element: <Navigate to="/simulation/thermodynamics" replace />,
      },
      {
        path: 'simulation/fluid-mechanics',
        element: <PublicRoute><BenchPage id="fluid-mechanics" /></PublicRoute>,
      },
      {
        path: 'simulation/fluid-mechanics-classic',
        element: <Navigate to="/simulation/fluid-mechanics" replace />,
      },
      {
        path: 'simulation/circular-motion',
        element: <PublicRoute><BenchPage id="circular-motion" /></PublicRoute>,
      },
      {
        path: 'simulation/circular-motion-classic',
        element: <Navigate to="/simulation/circular-motion" replace />,
      },
      {
        path: 'simulation/special-relativity',
        element: <PublicRoute><BenchPage id="special-relativity" /></PublicRoute>,
      },
      {
        path: 'special-relativity',
        element: <PublicRoute><BenchPage id="special-relativity" /></PublicRoute>,
      },
      {
        path: 'simulation/interference-diffraction',
        element: <PublicRoute><BenchPage id="interference-diffraction" /></PublicRoute>,
      },
      {
        path: 'simulation/plasma-physics',
        element: <PublicRoute><BenchPage id="plasma-physics" /></PublicRoute>,
      },
      {
        path: 'simulation/chemical-kinetics',
        element: <PublicRoute><BenchPage id="chemical-kinetics" /></PublicRoute>,
      },
      {
        path: 'simulation/organic-chemistry',
        element: <PublicRoute><BenchPage id="organic-chemistry" /></PublicRoute>,
      },
      {
        path: 'simulation/states-of-matter',
        element: <PublicRoute><BenchPage id="states-of-matter" /></PublicRoute>,
      },
      {
        path: 'simulation/acids-bases',
        element: <PublicRoute><BenchPage id="acids-bases" /></PublicRoute>,
      },
      {
        path: 'simulation/nuclear-applications',
        element: <PublicRoute><BenchPage id="nuclear-applications" /></PublicRoute>,
      },
      {
        path: 'simulation/living-cell',
        element: <PublicRoute><BenchPage id="living-cell" /></PublicRoute>,
      },
      {
        path: 'simulation/cell-division',
        element: <PublicRoute><BenchPage id="cell-division" /></PublicRoute>,
      },
      {
        path: 'simulation/photosynthesis-respiration',
        element: <PublicRoute><BenchPage id="photosynthesis-respiration" /></PublicRoute>,
      },
      {
        path: 'simulation/immune-system',
        element: <PublicRoute><BenchPage id="immune-system" /></PublicRoute>,
      },
      {
        path: 'simulation/evolution',
        element: <PublicRoute><BenchPage id="evolution" /></PublicRoute>,
      },
      {
        path: 'simulation/spatial-geometry',
        element: <PublicRoute><BenchPage id="spatial-geometry" /></PublicRoute>,
      },
      {
        path: 'simulation/probability',
        element: <PublicRoute><BenchPage id="probability" /></PublicRoute>,
      },
      {
        path: 'simulation/robotics',
        element: <Navigate to="/robotics/simulation" replace />,
      },
      {
        path: 'simulation/mechanical-engineering',
        element: <PublicRoute><BenchPage id="mechanical-engineering" /></PublicRoute>,
      },
      {
        path: 'simulation/photoelectric-effect',
        element: <PublicRoute><BenchPage id="photoelectric-effect" /></PublicRoute>,
      },
      {
        path: 'simulation/millikan-oil-drop',
        element: <PublicRoute><BenchPage id="millikan-oil-drop" /></PublicRoute>,
      },
      {
        path: 'simulation/black-hole-relativity',
        element: <PublicRoute><BenchPage id="black-hole-relativity" /></PublicRoute>,
      },
      {
        path: 'black-hole',
        element: <PublicRoute><BenchPage id="black-hole-relativity" /></PublicRoute>,
      },
      {
        path: 'simulation/rutherford-scattering',
        element: <PublicRoute><BenchPage id="rutherford-scattering" /></PublicRoute>,
      },
      {
        path: 'simulation/chemical-equilibrium',
        element: <PublicRoute><BenchPage id="chemical-equilibrium" /></PublicRoute>,
      },
      {
        path: 'simulation/crispr-gene-editing',
        element: <PublicRoute><BenchPage id="crispr-gene-editing" /></PublicRoute>,
      },
      {
        path: 'simulation/xray-diffraction',
        element: <PublicRoute><BenchPage id="xray-diffraction" /></PublicRoute>,
      },
      {
        path: 'simulation/aerodynamics-wind-tunnel',
        element: <PublicRoute><BenchPage id="aerodynamics-wind-tunnel" /></PublicRoute>,
      },
      {
        path: 'aerodynamics-wind-tunnel-simulation',
        element: <PublicRoute><BenchPage id="aerodynamics-wind-tunnel" /></PublicRoute>,
      },
      {
        path: 'aerodynamics-wind-tunnel',
        element: <PublicRoute><BenchPage id="aerodynamics-wind-tunnel" /></PublicRoute>,
      },
      {
        path: 'simulation/superconductivity',
        element: <PublicRoute><BenchPage id="superconductivity" /></PublicRoute>,
      },
      {
        path: 'simulation/orbital-mechanics',
        element: <PublicRoute><BenchPage id="orbital-mechanics" /></PublicRoute>,
      },
      {
        path: 'orbital-mechanics',
        element: <PublicRoute><BenchPage id="orbital-mechanics" /></PublicRoute>,
      },
      {
        path: 'simulation/laser-physics',
        element: <PublicRoute><BenchPage id="laser-physics" /></PublicRoute>,
      },
      {
        path: 'simulation/quantum-wave-interference',
        element: <PublicRoute><QuantumWaveInterferenceSimulation /></PublicRoute>,
      },
      {
        path: 'simulation/quantum-interference',
        element: <PublicRoute><QuantumWaveInterferenceSimulation /></PublicRoute>,
      },
      {
        path: 'simulation/energy-skate-park',
        element: <PublicRoute><EnergySkateParkSimulation /></PublicRoute>,
      },
      {
        path: 'simulation/circuit-construction-kit-dc',
        element: <PublicRoute><CircuitConstructionKitDcSimulation /></PublicRoute>,
      },
      {
        path: 'simulation/circuit-builder-interactive',
        element: <PublicRoute><CircuitConstructionKitDcSimulation /></PublicRoute>,
      },
      {
        path: 'simulation/membrane-transport',
        element: <PublicRoute><MembraneTransportSimulation /></PublicRoute>,
      },
      {
        path: 'simulation/models-of-the-hydrogen-atom',
        element: <PublicRoute><ModelsOfHydrogenAtomSimulation /></PublicRoute>,
      },
      {
        path: 'simulation/hydrogen-atom-models',
        element: <PublicRoute><ModelsOfHydrogenAtomSimulation /></PublicRoute>,
      },
      // 15 Interactive Simulations (Dhirwat Al-Elm 2.0)
      {
        path: 'simulation/build-a-nucleus',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="build-a-nucleus" /></PublicRoute>,
      },
      {
        path: 'simulation/bending-light',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="bending-light" /></PublicRoute>,
      },
      {
        path: 'simulation/faradays-electromagnetic-lab',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="faradays-electromagnetic-lab" /></PublicRoute>,
      },
      {
        path: 'simulation/geometric-optics-basics',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="geometric-optics-basics" /></PublicRoute>,
      },
      {
        path: 'simulation/pendulum-lab',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="pendulum-lab" /></PublicRoute>,
      },
      {
        path: 'simulation/wave-interference',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="wave-interference" /></PublicRoute>,
      },
      {
        path: 'simulation/natural-selection',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="natural-selection" /></PublicRoute>,
      },
      {
        path: 'simulation/my-solar-system',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="my-solar-system" /></PublicRoute>,
      },
      {
        path: 'simulation/ph-scale',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="ph-scale" /></PublicRoute>,
      },
      {
        path: 'simulation/neuron',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="neuron" /></PublicRoute>,
      },
      {
        path: 'simulation/quadrilateral',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="quadrilateral" /></PublicRoute>,
      },
      {
        path: 'simulation/hookes-law',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="hookes-law" /></PublicRoute>,
      },
      {
        path: 'simulation/quantum-measurement',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="quantum-measurement" /></PublicRoute>,
      },
      {
        path: 'simulation/balloons-and-static-electricity',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="balloons-and-static-electricity" /></PublicRoute>,
      },
      {
        path: 'simulation/projectile-sampling-distributions',
        element: <PublicRoute><InteractiveSimulationWorkbench simId="projectile-sampling-distributions" /></PublicRoute>,
      },
      {
        path: 'simulation/workbench/:simId',
        element: <PublicRoute><InteractiveSimulationWorkbench /></PublicRoute>,
      },
      {
        path: 'environmental-sustainability',
        element: <PublicRoute><EnvironmentalSustainability /></PublicRoute>,
      },
      {
        path: 'environmental/carbon-calculator',
        element: <PublicRoute><CarbonCalculator /></PublicRoute>,
      },
      {
        path: 'environmental/school-projects',
        element: <PublicRoute><SchoolProjects /></PublicRoute>,
      },
      {
        path: 'school-projects',
        element: <PublicRoute><SchoolProjects /></PublicRoute>,
      },
      {
        path: 'environmental/home-projects',
        element: <PublicRoute><HomeProjects /></PublicRoute>,
      },
      {
        path: 'environmental/personal-sustainability-index',
        element: <PublicRoute><PersonalSustainabilityIndex /></PublicRoute>,
      },
      {
        path: 'falak-knowledge-ai',
        element: <AuthGuard><FalakKnowledgeAI /></AuthGuard>,
      },
      {
        path: 'study-schedule',
        element: <AuthGuard><StudyScheduleCreator /></AuthGuard>,
      },
      {
        path: 'growth',
        element: <AuthGuard><Growth /></AuthGuard>,
      },
      {
        path: 'challenges',
        element: <AuthGuard><Challenges /></AuthGuard>,
      },
      {
        path: 'challenges/:id',
        element: <AuthGuard><Challenges /></AuthGuard>,
      },
      {
        path: 'student-progress',
        element: <Navigate to="/growth" replace />,
      },
      {
        path: 'psychological-guide',
        element: <AuthGuard><PsychologicalGuide /></AuthGuard>,
      },
      {
        path: 'environmental/student-projects',
        element: <PublicRoute><StudentProjects /></PublicRoute>,
      },
      {
        path: 'environmental/recycling-advisor',
        element: <PublicRoute><RecyclingProjectAdvisor /></PublicRoute>,
      },
      {
        path: 'recycling-project-advisor',
        element: <PublicRoute><RecyclingProjectAdvisor /></PublicRoute>,
      },
      {
        path: 'recycling-advisor',
        element: <Navigate to="/environmental/recycling-advisor" replace />,
      },
      {
        path: 'environmental/eco-predict',
        element: <PublicRoute><EcoPredictDashboard /></PublicRoute>,
      },
      {
        path: 'medical-assistant',
        element: <PublicRoute><MedicalAssistant /></PublicRoute>,
      },
      {
        path: 'administrators-teachers',
        element: <AuthGuard><AdministratorsTeachers /></AuthGuard>,
      },
      {
        path: 'art-design',
        element: <Navigate to="/btec/art" replace />,
      },
      {
        path: 'drawing-challenge/:roomId',
        element: <AuthGuard><DrawingChallengeRoom /></AuthGuard>,
      },
      {
        path: 'communication-bridge',
        element: <PublicRoute><BridgeHome /></PublicRoute>,
      },
      {
        path: 'teacher-registration',
        element: <AuthGuard><BridgeJoin role="teacher" /></AuthGuard>,
      },
      {
        path: 'teacher-dashboard',
        element: <AuthGuard><BridgeSpace role="teacher" tab="home" /></AuthGuard>,
      },
      {
        path: 'teacher/assignments',
        element: <AuthGuard><BridgeSpace role="teacher" tab="assignments" /></AuthGuard>,
      },
      {
        path: 'teacher/notes',
        element: <AuthGuard><BridgeSpace role="teacher" tab="notes" /></AuthGuard>,
      },
      {
        path: 'teacher/statistics',
        element: <AuthGuard><BridgeSpace role="teacher" tab="insights" /></AuthGuard>,
      },
      {
        path: 'teacher/chat',
        element: <AuthGuard><BridgeSpace role="teacher" tab="chat" /></AuthGuard>,
      },
      {
        path: 'teacher/messages',
        element: <AuthGuard><BridgeSpace role="teacher" tab="messages" /></AuthGuard>,
      },
      {
        path: 'parent-registration',
        element: <AuthGuard><BridgeJoin role="parent" /></AuthGuard>,
      },
      {
        path: 'parent-dashboard',
        element: <AuthGuard><BridgeSpace role="parent" tab="home" /></AuthGuard>,
      },
      {
        path: 'parent/assignments',
        element: <AuthGuard><BridgeSpace role="parent" tab="assignments" /></AuthGuard>,
      },
      {
        path: 'parent/notes',
        element: <AuthGuard><BridgeSpace role="parent" tab="notes" /></AuthGuard>,
      },
      {
        path: 'parent/chat',
        element: <AuthGuard><BridgeSpace role="parent" tab="chat" /></AuthGuard>,
      },
      {
        path: 'parent/messages',
        element: <AuthGuard><BridgeSpace role="parent" tab="messages" /></AuthGuard>,
      },
      {
        path: 'parent/reports',
        element: <AuthGuard><BridgeSpace role="parent" tab="reports" /></AuthGuard>,
      },
      {
        path: 'student-registration',
        element: <AuthGuard><BridgeJoin role="student" /></AuthGuard>,
      },
      {
        path: 'student-dashboard',
        element: <AuthGuard><BridgeSpace role="student" tab="home" /></AuthGuard>,
      },
      {
        path: 'student/assignments',
        element: <AuthGuard><BridgeSpace role="student" tab="assignments" /></AuthGuard>,
      },
      {
        path: 'student/notes',
        element: <AuthGuard><BridgeSpace role="student" tab="notes" /></AuthGuard>,
      },
      {
        path: 'student/chat',
        element: <AuthGuard><BridgeSpace role="student" tab="chat" /></AuthGuard>,
      },
      {
        path: 'admin',
        element: <SuperAdminControlHub />,
      },
      {
        path: 'control-center',
        element: <SuperAdminControlHub />,
      },
      {
        path: 'super-admin-control-hub',
        element: <SuperAdminControlHub />,
      },
      {
        path: 'omni-mind',
        element: <OmniMind />,
      },
      {
        path: 'omni-mind/maps',
        element: <OmniMindMaps />,
      },
      {
        path: 'omni-mind/maps/:id',
        element: <OmniMindMaps />,
      },

      {
        path: 'institutional-partnerships',
        element: <PublicRoute><InstitutionalPartnerships /></PublicRoute>,
      },
      {
        path: 'partnerships',
        element: <PublicRoute><InstitutionalPartnerships /></PublicRoute>,
      },
      {
        path: 'security-report',
        element: <PublicRoute><PlatformSecurityReport /></PublicRoute>,
      },
      {
        path: 'platform-security',
        element: <Navigate to="/security-report" replace />,
      },
      {
        path: 'security',
        element: <Navigate to="/security-report" replace />,
      },
      {
        path: 'education-section',
        element: <PublicRoute><EducationSection /></PublicRoute>,
      },
      {
        path: 'education',
        element: <PublicRoute><EducationSection /></PublicRoute>,
      },
      {
        path: 'comprehensive-education',
        element: <Navigate to="/education-section" replace />,
      },
      {
        path: 'education-hub',
        element: <Navigate to="/education-section" replace />,
      },
      {
        path: 'ai-assistant-section',
        element: <PublicRoute><AIAssistantSection /></PublicRoute>,
      },
      {
        path: 'jordanian-assistant',
        element: <AuthGuard><JordanianAssistant /></AuthGuard>,
      },
      {
        path: 'conversation/:conversationId',
        element: <AuthGuard><ConversationView /></AuthGuard>,
      },
      // Removed upload-textbooks, upload-jordanian-content, manage-jordanian-content routes
      // Upload is now only through "المصادر المتاحة" in JordanianAssistant
      {
        path: 'school-magazine',
        element: <PublicRoute><SchoolMagazine /></PublicRoute>,
      },
      {
        path: 'news/:id',
        element: <PublicRoute><NewsDetail /></PublicRoute>,
      },
      {
        path: 'ai-platform-builder',
        element: <AuthGuard><AIPlatformBuilder /></AuthGuard>,
      },
      {
        path: 'ai-platform-builder/:projectId',
        element: <AuthGuard><AIPlatformBuilder /></AuthGuard>,
      },
      {
        path: 'tenant-settings',
        element: <AuthGuard><TenantSettings /></AuthGuard>,
      },
      {
        path: 'platform-documentation',
        element: <PublicRoute><PlatformDocumentation /></PublicRoute>,
      },
      {
        path: 'docs',
        element: <PublicRoute><PlatformDocumentation /></PublicRoute>,
      },
      {
        path: 'documentation',
        element: <PublicRoute><PlatformDocumentation /></PublicRoute>,
      },
      {
        path: 'published/:slug',
        element: <PublicRoute><PublishedProject /></PublicRoute>,
      },
      {
        path: 'sign-language',
        element: <PublicRoute><SignLanguagePage /></PublicRoute>,
      },
      {
        path: 'sign-language/record',
        element: <AuthGuard><SignCorpusRecorder /></AuthGuard>,
      },
      {
        path: 'smart-city',
        element: <PublicRoute><SmartCitySection /></PublicRoute>,
      },
      {
        path: 'smart-city/architectural-design',
        element: <PublicRoute><AIArchitecturalDesign /></PublicRoute>,
      },
      {
        path: 'smart-city/robotic-construction',
        element: <PublicRoute><RoboticConstruction /></PublicRoute>,
      },
      {
        path: 'smart-city/interior-design',
        element: <PublicRoute><AIInteriorDesign /></PublicRoute>,
      },
      {
        path: 'gju-competition',
        element: <PublicRoute><GJUCompetition /></PublicRoute>,
      },
      {
        path: 'face-pay',
        element: <PublicRoute><FacePayAI /></PublicRoute>,
      },
      {
        path: 'ai-future-store',
        element: <PublicRoute><AIFutureStore /></PublicRoute>,
      },
      {
        path: 'gju/robotics-generator',
        element: <Navigate to="/robotics/generator" replace />,
      },
      {
        path: 'robotics-section',
        element: <Navigate to="/robotics/world" replace />,
      },
      {
        path: 'robotics',
        element: <PublicRoute><RoboticsHub /></PublicRoute>,
      },
      {
        path: 'robotics/world',
        element: <PublicRoute><RoboticsSection /></PublicRoute>,
      },
      {
        path: 'robotics/simulation',
        element: <PublicRoute><RoboticsSimulation /></PublicRoute>,
      },
      {
        path: 'robotics/generator',
        element: <PublicRoute><RoboticsGenerator /></PublicRoute>,
      },
      {
        path: 'gju/jordan-digital-twin',
        element: <PublicRoute><JordanDigitalTwin /></PublicRoute>,
      },
      
      
      {
        path: 'cancer-detection',
        element: <PublicRoute><CancerDetection /></PublicRoute>,
      },
      {
        path: 'damij/auth',
        element: <DamijAuth />,
      },
      {
        path: 'damij/auth/reset',
        element: <DamijResetPassword />,
      },
      {
        path: 'damij/doctor-survey',
        element: <DamijDoctorSurvey />,
      },
      {
        path: 'damij/results',
        element: <DamijResults />,
      },
      {
        path: 'docs',
        element: <DamijDocs />,
      },
      {
        path: 'damij',
        element: <DamijAuthGuard><DamijLayout /></DamijAuthGuard>,
        children: [
          { index: true, element: <DamijLanding /> },
          { path: 'docs', element: <DamijDocs /> },
          { path: 'doctor-survey', element: <DamijDoctorSurvey /> },
          { path: 'braille', element: <BrailleHome /> },
          
          { path: 'braille/braille-to-text', element: <BrailleToText /> },
          { path: 'braille/learn', element: <BrailleLearn /> },
          { path: 'braille/universal', element: <UniversalBrailleConverter /> },
          { path: 'braille/tactile', element: <TactileGraphics /> },
          { path: 'braille/interactive-learn', element: <InteractiveBrailleLearn /> },
          { path: 'blind-eye', element: <BlindEyeHome /> },
          { path: 'blind-eye/navigate', element: <BlindEyeNavigator /> },
          { path: 'blind-eye/settings', element: <BlindEyeSettings /> },
          { path: 'blind-eye/onboarding', element: <BlindEyeOnboarding /> },
          {
            path: 'autism',
            element: <AutismLayout />,
            children: [
              { index: true, element: <AutismHome /> },
              { path: 'diagnosis', element: <AutismDiagnosis /> },
              { path: 'therapy', element: <AutismTherapy /> },
              { path: 'plan', element: <AutismTherapyPlan /> },
              { path: 'play', element: <AutismGamePlayer /> },
              { path: 'profile', element: <AutismProfile /> },
              { path: 'program/setup', element: <AutismProgramSetup /> },
              { path: 'program/:programId', element: <AutismProgramCalendar /> },
              { path: 'program/:programId/dashboard', element: <AutismProgressDashboard /> },
              { path: 'program/:programId/day/:dayId', element: <AutismDayView /> },
            ],
          },
          { path: 'adhd', element: <ADHDHome /> },
          { path: 'adhd/screening', element: <ADHDScreening /> },
          { path: 'adhd/screening/report/:assessmentId', element: <ADHDScreeningReport /> },
          { path: 'adhd/screening/:instrumentKey', element: <ADHDInstrumentRunner /> },
          { path: 'adhd/assessment', element: <ADHDAssessmentHub /> },
          { path: 'adhd/assessment/cpt', element: <ADHDCPTTask /> },
          { path: 'adhd/assessment/nback', element: <ADHDNBackTask /> },
          { path: 'adhd/assessment/stroop', element: <ADHDStroopTask /> },
          { path: 'adhd/assessment/gonogo', element: <ADHDGoNoGoTask /> },
          { path: 'adhd/training', element: <ADHDTrainingHub /> },
          { path: 'adhd/training/focus', element: <ADHDFocusBuilder /> },
          { path: 'adhd/training/legacy', element: <ADHDTraining /> },
          { path: 'adhd/interventions', element: <ADHDInterventions /> },
          { path: 'adhd/dashboard', element: <ADHDDashboard /> },
          { path: 'adhd/resources', element: <ADHDResources /> },
          { path: 'adhd/games', element: <ADHDGamesHub /> },
          { path: 'adhd/games/play/:gameKey', element: <ADHDGamePlay /> },
          { path: 'adhd/games/report/:reportId', element: <ADHDDiagnosticReport /> },
          { path: 'adhd/program/setup', element: <ADHDProgramSetup /> },
          { path: 'adhd/program/:programId', element: <ADHDProgramCalendar /> },
          { path: 'adhd/program/:programId/day/:dayId', element: <ADHDProgramDay /> },
          { path: 'adhd/monthly', element: <ADHDMonthlyTracker /> },
          { path: 'dashboard', element: <DamijDashboard /> },
          { path: 'sign', element: <SignHome /> },
          { path: 'sign/translator', element: <SignTranslator /> },
          { path: 'sign/youtube', element: <YouTubeSignTranslator /> },
          { path: 'sign/dictionary', element: <SignDictionaryAdmin /> },
          { path: 'sign/vocab-overrides', element: <SignVocabOverridesAdmin /> },
          { path: 'sensory', element: <SensoryHome /> },
          { path: 'sensory/profile', element: <SensoryProfileSetup /> },
          { path: 'sensory/upload', element: <SensoryUpload /> },
          { path: 'sensory/output', element: <SensoryOutput /> },
          { path: 'sensory/image-tactile', element: <SensoryImageTactile /> },
          { path: 'sensory/log', element: <SensoryInteractionLog /> },
          { path: 'sensory/haptic-settings', element: <SensoryHapticSettings /> },
          { path: 'sensory/unified-comm', element: <SensoryUnifiedComm /> },
          { path: 'sensory/tri-sense', element: <SensoryTriSense /> },
          { path: 'sensory/adaptive-ui', element: <SensoryAdaptiveUI /> },
          { path: 'clinical', element: <ClinicalHome /> },
          { path: 'clinical/cases', element: <ClinicalCases /> },
          { path: 'clinical/lab', element: <ClinicalLab /> },
          { path: 'clinical/free', element: <ClinicalFreeExperiment /> },
          { path: 'clinical/reports', element: <ClinicalReports /> },
          { path: 'clinical/case/:caseId', element: <ClinicalCaseDetail /> },
          { path: 'clinical/lab/:sessionId', element: <ClinicalLabSession /> },
          { path: 'clinical/report/:reportId', element: <ClinicalReport /> },
          { path: 'clinical/dashboard', element: <ClinicalDashboard /> },
          { path: 'clinical/compare', element: <ClinicalCompare /> },
          { path: 'clinical/portfolio', element: <ClinicalPortfolio /> },
          { path: 'clinical/public/:token', element: <ClinicalPublicReport /> },
          { path: 'sources', element: <SourcesLibrary /> },
        ],
      },
      {
        path: 'sources',
        element: <Navigate to="/damij/sources" replace />,
      },
      {
        path: '*',
        element: <NotFound />,
      }
    ]
  }
]);

function App() {
  return (
    <ThemeProvider>
      <AccessibilityProvider>
        <RouterProvider router={router} />
      </AccessibilityProvider>
    </ThemeProvider>
  );
}

export default App;
