"""
===============================================================================
Kinectra AI Services — AI Coach Aryan Feedback & Prescription Service
Author: Sharad Singh (@sharad619619)
Description: Generates personalized sports biomechanics tactical advice and
             prescribed drills using Google Gemini API or intelligent
             biomechanical expert rule heuristics.
===============================================================================
"""

import os
import json
import urllib.request
from typing import Dict, List, Optional, Any


class AICoachService:
    """
    Multimodal AI Coaching service synthesizing computer vision kinematics,
    hardware IMU impact metrics, and sports science references.
    """

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.environ.get("GEMINI_API_KEY")

    def generate_coach_feedback(
        self,
        athlete_name: str,
        sport: str,
        dominant_hand: str,
        overall_score: int,
        breakdown: Dict[str, int],
        warnings: List[str],
        user_message: Optional[str] = None,
        chat_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """
        Generates tactical audio-friendly coaching feedback.
        Calls Gemini API when key is available, or uses biomechanical rules.
        """
        if self.api_key:
            try:
                return self._call_gemini_api(
                    athlete_name=athlete_name,
                    sport=sport,
                    dominant_hand=dominant_hand,
                    overall_score=overall_score,
                    breakdown=breakdown,
                    warnings=warnings,
                    user_message=user_message,
                    chat_history=chat_history
                )
            except Exception as e:
                print(f"⚠️ [AICoachService] Gemini API call exception: {e}. Falling back to rule engine.")

        return self._generate_rule_based_feedback(
            athlete_name=athlete_name,
            sport=sport,
            overall_score=overall_score,
            warnings=warnings,
            user_message=user_message
        )

    def _call_gemini_api(
        self,
        athlete_name: str,
        sport: str,
        dominant_hand: str,
        overall_score: int,
        breakdown: Dict[str, int],
        warnings: List[str],
        user_message: Optional[str],
        chat_history: Optional[List[Dict[str, str]]]
    ) -> str:
        url = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"

        warnings_text = "\n".join(f"- {w}" for w in warnings) if warnings else "None detected."
        prompt = (
            f"You are Coach Aryan, Kinectra's elite sports biomechanics specialist.\n"
            f"Athlete: {athlete_name}\n"
            f"Sport: {sport} ({dominant_hand}-handed)\n"
            f"Overall Biomechanical Score: {overall_score}/100\n"
            f"Breakdown: Posture: {breakdown.get('posture', 0)}, Alignment: {breakdown.get('alignment', 0)}, "
            f"Stability: {breakdown.get('stability', 0)}, Efficiency: {breakdown.get('efficiency', 0)}\n"
            f"Biomechanical Warnings:\n{warnings_text}\n\n"
            f"Instructions:\n"
            f"1. Provide concise, direct tactical coaching feedback (2-3 sentences max for TTS compatibility).\n"
            f"2. Cite specific kinetic chain cues (e.g. knee brace, elbow height, trunk balance).\n"
            f"3. Maintain an encouraging and authoritative coach tone."
        )

        messages = [{"role": "system", "content": prompt}]
        if chat_history:
            for turn in chat_history[-4:]:
                role = "assistant" if turn.get("role") in ["assistant", "coach"] else "user"
                messages.append({"role": role, "content": turn.get("content", "")})

        user_content = user_message or "Analyze my action from this session and provide actionable technique adjustments."
        messages.append({"role": "user", "content": user_content})

        req_payload = {
            "model": "gemini-1.5-flash",
            "messages": messages,
            "temperature": 0.3,
            "max_tokens": 160
        }

        req = urllib.request.Request(
            url,
            data=json.dumps(req_payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            },
            method="POST"
        )

        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["choices"][0]["message"]["content"].strip()

    def _generate_rule_based_feedback(
        self,
        athlete_name: str,
        sport: str,
        overall_score: int,
        warnings: List[str],
        user_message: Optional[str]
    ) -> str:
        if warnings:
            primary_warning = warnings[0]
            if "elbow" in primary_warning.lower():
                return f"Attention {athlete_name}: Keep your bowling arm locked overhead through release. Aim for maximum extension to eliminate elbow flexion and protect legal bowling technique."
            elif "knee" in primary_warning.lower():
                return f"Notice your front knee brace at landing, {athlete_name}. Focus on planting a firm front leg to transfer full ground reaction force upward through your kinetic chain."
            elif "spine" in primary_warning.lower():
                return f"We're seeing excess lateral trunk tilt ({overall_score}% score). Keep your core engaged and head tall through delivery to eliminate lumbar shear stress."
            else:
                return f"Good session {athlete_name}. Maintain your rotational rhythm through release and focus on stabilizing your follow-through."
        else:
            return f"Outstanding execution {athlete_name}! Your kinetic chain alignment and release velocity reached {overall_score}%. Keep this solid rhythm in your next repetitions."
