import {
  MousePointer2,
  Pencil,
  Type,
  Trash2,
  Undo,
  Redo,
  Check,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { ToolbarColorPicker } from "./ToolbarColorPicker";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

interface AnnotatorToolbarProps {
  tool: "select" | "draw" | "text";
  color: string;
  selectedId: string | null;
  historyStep: number;
  historyLength: number;
  onToolChange: (tool: "select" | "draw" | "text") => void;
  onColorChange: (color: string) => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSubmit: () => void;
  onDeactivate: () => void;
  hasSubmitHandler: boolean;
}

export const AnnotatorToolbar = ({
  tool,
  color,
  selectedId,
  historyStep,
  historyLength,
  onToolChange,
  onColorChange,
  onDelete,
  onUndo,
  onRedo,
  onSubmit,
  onDeactivate,
  hasSubmitHandler,
}: AnnotatorToolbarProps) => {
  const { t } = useTranslation("preview");
  return (
    <div className="flex items-center justify-center p-2 border-b space-x-2">
      {/* Tool Selection Buttons */}
      <div className="flex space-x-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={() => onToolChange("select")}
                aria-label={t("annotator.select")}
                className={cn(
                  "p-1 rounded transition-colors duration-200",
                  tool === "select"
                    ? "bg-purple-500 text-white hover:bg-purple-600 dark:bg-purple-600 dark:hover:bg-purple-700"
                    : " text-purple-700 hover:bg-purple-200  dark:text-purple-300 dark:hover:bg-purple-900",
                )}
              />
            }
          >
            <MousePointer2 size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.select")}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={() => onToolChange("draw")}
                aria-label={t("annotator.draw")}
                className={cn(
                  "p-1 rounded transition-colors duration-200",
                  tool === "draw"
                    ? "bg-purple-500 text-white hover:bg-purple-600 dark:bg-purple-600 dark:hover:bg-purple-700"
                    : " text-purple-700 hover:bg-purple-200  dark:text-purple-300 dark:hover:bg-purple-900",
                )}
              />
            }
          >
            <Pencil size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.draw")}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={() => onToolChange("text")}
                aria-label={t("annotator.text")}
                className={cn(
                  "p-1 rounded transition-colors duration-200",
                  tool === "text"
                    ? "bg-purple-500 text-white hover:bg-purple-600 dark:bg-purple-600 dark:hover:bg-purple-700"
                    : "text-purple-700 hover:bg-purple-200  dark:text-purple-300 dark:hover:bg-purple-900",
                )}
              />
            }
          >
            <Type size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.text")}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger>
            <div className="p-1 rounded transition-colors duration-200 hover:bg-purple-200 dark:hover:bg-purple-900">
              <ToolbarColorPicker color={color} onChange={onColorChange} />
            </div>
          </TooltipTrigger>
          <TooltipContent>{t("annotator.color")}</TooltipContent>
        </Tooltip>

        <div className="w-px bg-gray-200 dark:bg-gray-700 h-4" />

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={onDelete}
                aria-label={t("annotator.delete")}
                className="p-1 rounded transition-colors duration-200 text-purple-700 hover:bg-purple-200  dark:text-purple-300 dark:hover:bg-purple-900 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!selectedId}
              />
            }
          >
            <Trash2 size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.deleteSelected")}</TooltipContent>
        </Tooltip>

        <div className="w-px bg-gray-200 dark:bg-gray-700 h-4" />

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={onUndo}
                aria-label={t("annotator.undo")}
                className="p-1 rounded transition-colors duration-200 text-purple-700 hover:bg-purple-200  dark:text-purple-300 dark:hover:bg-purple-900 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={historyStep === 0}
              />
            }
          >
            <Undo size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.undo")}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={onRedo}
                aria-label={t("annotator.redo")}
                className="p-1 rounded transition-colors duration-200 text-purple-700 hover:bg-purple-200  dark:text-purple-300 dark:hover:bg-purple-900 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={historyStep === historyLength - 1}
              />
            }
          >
            <Redo size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.redo")}</TooltipContent>
        </Tooltip>

        <div className="w-px bg-gray-200 dark:bg-gray-700 h-4" />

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={onSubmit}
                aria-label={t("annotator.addToChat")}
                className="p-1 rounded transition-colors duration-200 text-purple-700 hover:bg-purple-200 dark:text-purple-300 dark:hover:bg-purple-900 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!hasSubmitHandler}
              />
            }
          >
            <Check size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.addToChat")}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                onClick={onDeactivate}
                aria-label={t("annotator.closeAnnotator")}
                className="p-1 rounded transition-colors duration-200 text-purple-700 hover:bg-purple-200 dark:text-purple-300 dark:hover:bg-purple-900"
              />
            }
          >
            <X size={16} />
          </TooltipTrigger>
          <TooltipContent>{t("annotator.closeAnnotator")}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};
