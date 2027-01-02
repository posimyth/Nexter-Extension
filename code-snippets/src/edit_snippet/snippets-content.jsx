import React, { useMemo, useState, useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import CodeMirror from "codemirror";
import { UnControlled as CodeMirrorReact } from "react-codemirror2";
import "codemirror/lib/codemirror.css";
import "codemirror/theme/dracula.css";
import "codemirror/mode/xml/xml.js";
import "codemirror/mode/htmlmixed/htmlmixed";
import "codemirror/mode/javascript/javascript.js";
import "codemirror/mode/css/css";
import "codemirror/mode/php/php";

import 'codemirror/addon/lint/lint.css';
import 'codemirror/addon/lint/lint';

import 'codemirror/addon/lint/html-lint';
import { HTMLHint } from 'htmlhint';
window.HTMLHint = HTMLHint;

import "codemirror/addon/lint/javascript-lint";
import "codemirror/addon/hint/javascript-hint";

import 'codemirror/addon/hint/show-hint.css';
import 'codemirror/addon/hint/show-hint';
import 'codemirror/addon/hint/html-hint';

// --- CSS Lint & Hint ---
import 'codemirror/addon/hint/css-hint';
import "codemirror/addon/lint/css-lint";
import { CSSLint } from "csslint";
window.CSSLint = CSSLint;

import "codemirror/addon/display/fullscreen.css";
import "codemirror/addon/display/fullscreen";

const SnipContent = forwardRef((props, ref) => {
    const [val, setVal] = useState(props.value || '');
    const [diagnostics, setDiagnostics] = useState([]);
    const editorRef = useRef(null);
    const initialValue = useRef(props.value || '');
    const [fullScreen, setFullScreen] = useState(false);

    useEffect(() => {
        props.onChange(val);
    }, [val]);

    useImperativeHandle(ref, () => ({
        insertText: (text) => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            const cursor = doc.getCursor();
            doc.replaceRange(text, cursor);
            const newValue = doc.getValue();
            setVal(newValue);
            props.onChange(newValue);
          }
        },
        setValue: (text) => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            doc.setValue(text || '');
            setVal(text);
          }
        },
        getValue: () => {
          const editor = editorRef.current;
          if (editor) {
            return editor.getDoc().getValue();
          }
          return '';
        },
        getCursorPosition: () => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            return doc.indexFromPos(doc.getCursor());
          }
          return 0;
        },
        getSelection: () => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            const selection = doc.getSelection();
            const ranges = doc.listSelections();
            if (ranges.length > 0) {
              const start = doc.indexFromPos(ranges[0].anchor);
              const end = doc.indexFromPos(ranges[0].head);
              return {
                text: selection,
                start: Math.min(start, end),
                end: Math.max(start, end),
                hasSelection: selection.length > 0
              };
            }
          }
          return { text: '', start: 0, end: 0, hasSelection: false };
        },
        replaceSelection: (text) => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            doc.replaceSelection(text);
            const newValue = doc.getValue();
            setVal(newValue);
            props.onChange(newValue);
          }
        },
        appendText: (text) => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            const currentValue = doc.getValue();
            const newValue = currentValue + (currentValue ? '\n' : '') + text;
            doc.setValue(newValue);
            setVal(newValue);
            props.onChange(newValue);
          }
        },
        insertAtPosition: (text, position) => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            const pos = doc.posFromIndex(position);
            doc.replaceRange(text, pos);
            const newValue = doc.getValue();
            setVal(newValue);
            props.onChange(newValue);
          }
        },
        replaceRange: (text, start, end) => {
          const editor = editorRef.current;
          if (editor) {
            const doc = editor.getDoc();
            const startPos = doc.posFromIndex(start);
            const endPos = doc.posFromIndex(end);
            doc.replaceRange(text, startPos, endPos);
            const newValue = doc.getValue();
            setVal(newValue);
            props.onChange(newValue);
          }
        }
    }));

    const toggleFullscreen = () => {
        const cm = editorRef.current;
        const nextState = !fullScreen;
        cm.setOption("fullScreen", nextState);
        setFullScreen(nextState); 
    };
    const options = useMemo(() => {
      const baseOptions = {
            mode: props.type === "php" ? { name: "application/x-httpd-php", startOpen: true } : props.type,
            theme: "dracula",
            lineNumbers: true,
            gutters: ["CodeMirror-lint-markers"],
            autoRefresh: true,
            direction: "ltr",
            matchBrackets: true,
            lineWrapping: true,

            indentWithTabs: true,
            indentUnit: 4,
            tabSize: 4,
            smartIndent: true,
            viewportMargin: Infinity,
            // KEY FIXES
            extraKeys: {
                Tab: (cm) => {
                    if (cm.state.completionActive) {
                        cm.state.completionActive.widget.pick();
                        return;
                    }
                    if (cm.somethingSelected()) {
                        cm.indentSelection("add");
                    } else {
                        cm.replaceSelection("    ", "end");   // insert 4 spaces
                    }
                },
                "Shift-Tab": (cm) => cm.indentSelection("subtract"),
                "F11": cm => {
                    const next = !fullScreen;
                    cm.setOption("fullScreen", next);
                    setFullScreen(next);
                },
                "Esc": cm => {
                    if (fullScreen) {
                        cm.setOption("fullScreen", false);
                        setFullScreen(false);
                    }
                }
                //"Ctrl-Space": "autocomplete"
            },
            lint: true,
            hintOptions: {
                completeSingle: false,
            },
           // AUTOCOMPLETE TRIGGER
            onInputRead(cm, change) {
                const typed = change.text[0];
                if (!typed) return;

                // HTML triggers
                if (typed === "<" || /^[a-zA-Z]$/.test(typed)) {
                    cm.showHint({ completeSingle: false });
                    return;
                }

                // CSS triggers
                if (props.type === "css" && /[\w-]/.test(typed)) {
                    cm.showHint({ hint: CodeMirror.hint.css, completeSingle: false });
                    return;
                }

                // JS triggers
                if (props.type === "javascript" && /[\w$.]/.test(typed)) {
                    cm.showHint({ hint: CodeMirror.hint.javascript, completeSingle: false });
                    return;
                }
            }
        };
    
        return baseOptions;
    }, [props.type]);

    const handleEditorChange = (editor, data, value) => {
        if (value !== val) {
            setVal(value);
        }
    };

    const filteredDiagnostics = useMemo(() => {
        return diagnostics.filter((diag, index, self) =>
            index === self.findIndex(
                (d) =>
                    d.from === diag.from &&
                    d.to === diag.to &&
                    d.severity === diag.severity &&
                    d.message === diag.message &&
                    d.source === diag.source
            )
        );
    }, [diagnostics]);

    return (
        <div className={"nxt-code-mirror-wrapper nxt-code-type-" + props.type}>
            {filteredDiagnostics.map((diag, index) => (
                <div key={index} className="nxt-code-error-log">
                    {`${diag.source}: ${diag.message} at ${diag.from}`}
                </div>
            ))}
            <CodeMirrorReact
                options={options}
                editorDidMount={(editor) => {
                    editorRef.current = editor;
                    // Set initial value
                    if (initialValue.current) {
                        editor.setValue(initialValue.current);
                    }
                  }}
                onChange={handleEditorChange}
                onInputRead={options.onInputRead}
            />
            <button className={"nxt-fullscreen-btn"+ (fullScreen ? " active-screen" : "")} onClick={toggleFullscreen}>
              {!fullScreen ?
                <svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" fill="none" viewBox="0 0 128 128"><path stroke="#D1D1D6" strokeWidth="8" d="M55 104H24V73m49-49h31v31m-80 0V24h31m49 49v31H73"/></svg>
                :
                <svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" fill="none" viewBox="0 0 128 128"><path stroke="#D1D1D6" strokeWidth="8" d="M114 77H77v37m37-64H77V13m-27 0v37H13m37 64V77H13"/></svg>
              }
            </button>
        </div>
    );
});

export default SnipContent;
