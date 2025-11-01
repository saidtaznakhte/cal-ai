import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode, useMemo } from 'react';
import { Page, Meal, Theme, MacroGoals, WeightEntry, UserProfile, FoodSearchResult, Activity, UserData, Gender, ActivityLevel, PrimaryGoal, UnitSystem, PreppedMeal, MealType, ThemePreference, CustomActivity } from '../types';
import { toYYYYMMDD } from '../utils/dateUtils';

// A custom hook to manage state in localStorage
function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value: T) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
}

const calculateGoals = (profile: Omit<UserProfile, 'id'>, weightLbs: number): MacroGoals => {
    const weightInKg = weightLbs / 2.20462;
    const heightInCm = profile.height * 2.54;
    
    let bmr: number;
    if (profile.gender === Gender.Male) {
        bmr = (10 * weightInKg) + (6.25 * heightInCm) - (5 * profile.age) + 5;
    } else if (profile.gender === Gender.Female) {
        bmr = (10 * weightInKg) + (6.25 * heightInCm) - (5 * profile.age) - 161;
    } else {
        bmr = (10 * weightInKg) + (6.25 * heightInCm) - (5 * profile.age) - 78;
    }

    const activityMultipliers: Record<ActivityLevel, number> = {
        [ActivityLevel.Sedentary]: 1.2,
        [ActivityLevel.LightlyActive]: 1.375,
        [ActivityLevel.ModeratelyActive]: 1.55,
        [ActivityLevel.Active]: 1.725,
        [ActivityLevel.VeryActive]: 1.9,
    };
    
    const maintenanceCalories = bmr * activityMultipliers[profile.activityLevel];

    let targetCalories: number;
    switch (profile.primaryGoal) {
        case PrimaryGoal.LoseWeight:
            targetCalories = maintenanceCalories - 500;
            break;
        case PrimaryGoal.GainMuscle:
            targetCalories = maintenanceCalories + 300;
            break;
        case PrimaryGoal.MaintainWeight:
        default:
            targetCalories = maintenanceCalories;
            break;
    }
    
    const carbs = Math.round((targetCalories * 0.40) / 4);
    const protein = Math.round((targetCalories * 0.30) / 4);
    const fats = Math.round((targetCalories * 0.30) / 9);

    return { protein, carbs, fats };
};


interface AppContextState {
  // Auth state
  currentUserId: string | null;
  currentUser: UserData | null;
  users: UserProfile[];
  
  // Auth actions
  login: (userId: string) => void;
  logout: () => void;
  register: (profileData: Omit<UserProfile, 'id'>, currentWeight: number) => void;
  deleteCurrentUser: () => void;
  startRegistration: () => void;
  cancelRegistration: () => void;
  isRegistering: boolean;

  // App state (for logged-in user)
  page: Page;
  loggedMeals: Meal[];
  loggedActivities: Activity[];
  theme: Theme;
  themePreference: ThemePreference;
  profile: UserProfile;
  macroGoals: MacroGoals;
  weightHistory: WeightEntry[];
  goalWeight: number;
  currentWeight: number;
  waterIntakeHistory: { [date: string]: number };
  waterGoal: number;
  stepsHistory: { [date: string]: number };
  stepsGoal: number;
  dayStreak: number;
  favoriteFoods: FoodSearchResult[];
  preppedMeals: PreppedMeal[];
  customActivities: CustomActivity[];
  selectedMeal: { meal: Meal; index: number } | null;
  
  // App actions
  navigateTo: (newPage: Page) => void;
  handleThemePreferenceChange: (preference: ThemePreference) => void;
  handleMealLogged: (meal: Meal) => void;
  handleMealRemoved: (mealIndex: number) => void;
  handleActivityLogged: (activity: Activity) => void;
  handleActivityRemoved: (activityIndex: number) => void;
  handleMacrosUpdate: (newGoals: MacroGoals) => void;
  handleWeightUpdate: (newCurrentWeight: number, newGoalWeight: number) => void;
  handleProfileUpdate: (newProfile: UserProfile) => void;
  handleWaterIntakeUpdate: (date: string, newIntake: number) => void;
  toggleFavoriteFood: (food: FoodSearchResult) => void;
  handlePreppedMealAdd: (meal: Omit<PreppedMeal, 'id'>) => void;
  handlePreppedMealLogged: (logDetails: { meal: PreppedMeal; servings: number; mealType: MealType; date: string }) => void;
  handlePreppedMealDelete: (mealId: string) => void;
  handleCustomActivityAdd: (activity: CustomActivity) => void;
  viewMealDetail: (index: number | null) => void;
}

const AppContext = createContext<AppContextState | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [usersData, setUsersData] = useLocalStorage<{ [id: string]: UserData }>('cal-ai-users-data', {});
  const [currentUserId, setCurrentUserId] = useLocalStorage<string | null>('cal-ai-current-user-id', null);
  const [theme, setTheme] = useState<Theme>('light');
  const [isRegistering, setIsRegistering] = useState(false);
  const [selectedMealIndex, setSelectedMealIndex] = useState<number | null>(null);

  const currentUser = useMemo(() => {
    return currentUserId ? usersData[currentUserId] : null;
  }, [currentUserId, usersData]);

  const selectedMeal = useMemo(() => {
    if (currentUser && selectedMealIndex !== null && currentUser.loggedMeals[selectedMealIndex]) {
        return { meal: currentUser.loggedMeals[selectedMealIndex], index: selectedMealIndex };
    }
    return null;
  }, [currentUser, selectedMealIndex]);
  
  useEffect(() => {
    const preference = currentUser?.themePreference || 'system';
    const root = window.document.documentElement;

    const applyTheme = (t: 'light' | 'dark') => {
        setTheme(t);
        root.classList.remove('light', 'dark');
        root.classList.add(t);
    };

    if (preference === 'light' || preference === 'dark') {
        applyTheme(preference);
        return; 
    }

    // Handle 'system' preference
    const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const changeHandler = (e: MediaQueryListEvent) => {
        applyTheme(e.matches ? 'dark' : 'light');
    };

    applyTheme(darkModeQuery.matches ? 'dark' : 'light');
    darkModeQuery.addEventListener('change', changeHandler);

    return () => darkModeQuery.removeEventListener('change', changeHandler);
  }, [currentUser?.themePreference]);

  const users = useMemo(() => {
    return Object.values(usersData).map(ud => ud.profile);
  }, [usersData]);

  const updateCurrentUser = (updater: (userData: UserData) => UserData) => {
    if (!currentUserId) return;
    const updatedUserData = updater(usersData[currentUserId]);
    setUsersData({
      ...usersData,
      [currentUserId]: updatedUserData,
    });
  };

  const login = useCallback((userId: string) => {
    if (usersData[userId]) {
      setCurrentUserId(userId);
    }
  }, [usersData, setCurrentUserId]);

  const logout = useCallback(() => {
    setCurrentUserId(null);
  }, [setCurrentUserId]);

  const register = useCallback((profileData: Omit<UserProfile, 'id'>, currentWeightLbs: number) => {
    const id = crypto.randomUUID();
    const newProfile: UserProfile = { ...profileData, id };
    
    const initialMacroGoals = calculateGoals(profileData, currentWeightLbs);
    
    const newUser: UserData = {
        profile: newProfile,
        loggedMeals: [],
        loggedActivities: [],
        macroGoals: initialMacroGoals,
        weightHistory: [{ date: toYYYYMMDD(new Date()), weight: currentWeightLbs }],
        goalWeight: profileData.primaryGoal === PrimaryGoal.LoseWeight ? currentWeightLbs - 15 : currentWeightLbs,
        waterIntakeHistory: {},
        waterGoal: 90,
        stepsHistory: {},
        stepsGoal: 10000,
        dayStreak: 0,
        favoriteFoods: [],
        preppedMeals: [],
        page: Page.Dashboard,
        themePreference: 'system',
        customActivities: [],
    };

    setUsersData({ ...usersData, [id]: newUser });
    setCurrentUserId(id);
    setIsRegistering(false);
  }, [usersData, setUsersData, setCurrentUserId]);

  const deleteCurrentUser = useCallback(() => {
     if (currentUserId && window.confirm("DANGER: Are you sure you want to delete this profile? This action is irreversible.")) {
      const newUsersData = { ...usersData };
      delete newUsersData[currentUserId];
      setUsersData(newUsersData);
      setCurrentUserId(null);
    }
  }, [currentUserId, usersData, setUsersData, setCurrentUserId]);

  const navigateTo = useCallback((newPage: Page) => {
    if (currentUser?.page === Page.MealDetail && newPage !== Page.MealDetail) {
      setSelectedMealIndex(null);
    }
    updateCurrentUser(ud => ({ ...ud, page: newPage }));
  }, [updateCurrentUser, currentUser?.page]);
  
  const viewMealDetail = useCallback((index: number | null) => {
    setSelectedMealIndex(index);
    if (index !== null) {
      navigateTo(Page.MealDetail);
    }
  }, [navigateTo]);

  const handleThemePreferenceChange = useCallback((preference: ThemePreference) => {
    updateCurrentUser(ud => ({ ...ud, themePreference: preference }));
  }, [updateCurrentUser]);

  const handleMealLogged = useCallback((meal: Meal) => {
    updateCurrentUser(ud => ({ ...ud, loggedMeals: [...ud.loggedMeals, meal], page: Page.Dashboard }));
  }, [updateCurrentUser]);
  
  const handleMealRemoved = useCallback((mealIndex: number) => {
    updateCurrentUser(ud => ({ ...ud, loggedMeals: ud.loggedMeals.filter((_, index) => index !== mealIndex) }));
    if (selectedMealIndex === mealIndex) {
        setSelectedMealIndex(null);
    }
  }, [updateCurrentUser, selectedMealIndex]);

  const handleActivityLogged = useCallback((activity: Activity) => {
    updateCurrentUser(ud => ({ ...ud, loggedActivities: [...ud.loggedActivities, activity], page: Page.Dashboard }));
  }, [updateCurrentUser]);

  const handleActivityRemoved = useCallback((activityIndex: number) => {
    updateCurrentUser(ud => ({ ...ud, loggedActivities: ud.loggedActivities.filter((_, index) => index !== activityIndex) }));
  }, [updateCurrentUser]);
  
  const handleMacrosUpdate = useCallback((newGoals: MacroGoals) => {
    updateCurrentUser(ud => ({ ...ud, macroGoals: newGoals, page: Page.Settings }));
  }, [updateCurrentUser]);
  
  const handleWeightUpdate = useCallback((newCurrentWeightLbs: number, newGoalWeightLbs: number) => {
    updateCurrentUser(ud => {
      const today = toYYYYMMDD(new Date());
      const newHistory = [...ud.weightHistory];
      const todayEntryIndex = newHistory.findIndex(entry => entry.date === today);

      if (todayEntryIndex > -1) {
        newHistory[todayEntryIndex].weight = newCurrentWeightLbs;
      } else {
        newHistory.push({ date: today, weight: newCurrentWeightLbs });
      }
      newHistory.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      return { ...ud, weightHistory: newHistory, goalWeight: newGoalWeightLbs, page: Page.Settings };
    });
  }, [updateCurrentUser]);
  
  const handleProfileUpdate = useCallback((newProfile: UserProfile) => {
    updateCurrentUser(ud => ({ ...ud, profile: newProfile, page: Page.Settings }));
  }, [updateCurrentUser]);
  
  const handleWaterIntakeUpdate = useCallback((date: string, newIntake: number) => {
    updateCurrentUser(ud => ({
      ...ud,
      waterIntakeHistory: { ...ud.waterIntakeHistory, [date]: Math.max(0, newIntake) },
    }));
  }, [updateCurrentUser]);
  
  const toggleFavoriteFood = useCallback((food: FoodSearchResult) => {
    updateCurrentUser(ud => {
      const isFavorited = ud.favoriteFoods.some(fav => fav.name.toLowerCase() === food.name.toLowerCase());
      if (isFavorited) {
        return { ...ud, favoriteFoods: ud.favoriteFoods.filter(fav => fav.name.toLowerCase() !== food.name.toLowerCase()) };
      } else {
        return { ...ud, favoriteFoods: [...ud.favoriteFoods, food] };
      }
    });
  }, [updateCurrentUser]);

  const handlePreppedMealAdd = useCallback((mealData: Omit<PreppedMeal, 'id'>) => {
      const newMeal: PreppedMeal = { ...mealData, id: crypto.randomUUID() };
      updateCurrentUser(ud => ({ ...ud, preppedMeals: [...(ud.preppedMeals || []), newMeal] }));
  }, [updateCurrentUser]);

  const handlePreppedMealLogged = useCallback((logDetails: { meal: PreppedMeal; servings: number; mealType: MealType; date: string }) => {
      const { meal, servings, mealType, date } = logDetails;
      if (servings <= 0) return;
      const loggedMeal: Meal = {
          name: `${meal.name} (${servings} serving${servings > 1 ? 's' : ''})`,
          calories: Math.round(meal.caloriesPerServing * servings),
          protein: parseFloat((meal.proteinPerServing * servings).toFixed(1)),
          carbs: parseFloat((meal.carbsPerServing * servings).toFixed(1)),
          fats: parseFloat((meal.fatsPerServing * servings).toFixed(1)),
          type: mealType,
          date: date,
      };
      updateCurrentUser(ud => ({ ...ud, loggedMeals: [...ud.loggedMeals, loggedMeal], page: Page.Dashboard }));
  }, [updateCurrentUser]);

  const handlePreppedMealDelete = useCallback((mealId: string) => {
      updateCurrentUser(ud => ({...ud, preppedMeals: ud.preppedMeals.filter(m => m.id !== mealId)}));
  }, [updateCurrentUser]);

  const handleCustomActivityAdd = useCallback((activity: CustomActivity) => {
    updateCurrentUser(ud => ({
        ...ud,
        customActivities: [...(ud.customActivities || []), activity],
    }));
  }, [updateCurrentUser]);


  const value: AppContextState = {
    currentUserId,
    currentUser,
    users,
    login,
    logout,
    register,
    deleteCurrentUser,
    isRegistering,
    startRegistration: () => setIsRegistering(true),
    cancelRegistration: () => setIsRegistering(false),
    
    page: currentUser?.page || Page.Dashboard,
    loggedMeals: currentUser?.loggedMeals || [],
    loggedActivities: currentUser?.loggedActivities || [],
    theme,
    themePreference: currentUser?.themePreference || 'system',
    profile: currentUser?.profile || { id: '', name: '...', age: 0, avatar: '👤', gender: Gender.Other, height: 0, activityLevel: ActivityLevel.Sedentary, primaryGoal: PrimaryGoal.MaintainWeight, unitSystem: UnitSystem.Imperial },
    macroGoals: currentUser?.macroGoals || { protein: 0, carbs: 0, fats: 0 },
    weightHistory: currentUser?.weightHistory || [],
    goalWeight: currentUser?.goalWeight || 0,
    currentWeight: currentUser?.weightHistory.length > 0 ? currentUser.weightHistory[currentUser.weightHistory.length - 1].weight : 0,
    waterIntakeHistory: currentUser?.waterIntakeHistory || {},
    waterGoal: currentUser?.waterGoal || 90,
    stepsHistory: currentUser?.stepsHistory || {},
    stepsGoal: currentUser?.stepsGoal || 10000,
    dayStreak: currentUser?.dayStreak || 0,
    favoriteFoods: currentUser?.favoriteFoods || [],
    preppedMeals: currentUser?.preppedMeals || [],
    customActivities: currentUser?.customActivities || [],
    selectedMeal,
    
    navigateTo,
    handleThemePreferenceChange,
    handleMealLogged,
    handleMealRemoved,
    handleActivityLogged,
    handleActivityRemoved,
    handleMacrosUpdate,
    handleWeightUpdate,
    handleProfileUpdate,
    handleWaterIntakeUpdate,
    toggleFavoriteFood,
    handlePreppedMealAdd,
    handlePreppedMealLogged,
    handlePreppedMealDelete,
    handleCustomActivityAdd,
    viewMealDetail,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = (): AppContextState => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
