import { createContext, useContext } from 'react';
import { isLeadRole, type TeamRole } from './teamApi';

/** المبرمجون (مسؤول الذكاء الاصطناعي) ما بيشوفوا النقاط بلوحتهم، بقرار المدير. المشرفون بيضلوا يشوفوها لأنهم بيقيّموا غيرهم. */
export const hidesPoints = (roles: TeamRole[]) => roles.includes('ai_manager') && !isLeadRole(roles);

export const HidePointsContext = createContext(false);
export const useHidePoints = () => useContext(HidePointsContext);
