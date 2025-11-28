import React, { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";

import Input from "../../shared/components/FormElements/Input";
import Button from "../../shared/components/FormElements/Button";
import Card from "../../shared/components/UIElements/Card";
import LoadingSpinner from "../../shared/components/UIElements/LoadingSpinner";
import ErrorModal from "../../shared/components/UIElements/ErrorModal";
import {
  VALIDATOR_REQUIRE,
  VALIDATOR_MINLENGTH,
} from "../../shared/util/validators";
import { useForm } from "../../shared/hooks/form-hook";
import { useHttpClient } from "../../shared/hooks/http-hook";
import { AuthContext } from "../../shared/context/auth-context";
import "./PlaceForm.css";

const UpdateEntry = () => {
  const auth = useContext(AuthContext);
  const { isLoading, error, sendRequest, clearError } = useHttpClient();
  const [loadedEntry, setLoadedEntry] = useState();
  const entryId = useParams().entryId;
  const navigate = useNavigate();

  console.log("--- UPDATE ENTRY COMPONENT MOUNTED ---");
  console.log("Entry ID:", entryId);
  console.log("Auth User ID:", auth.userId);
  console.log("Is Loading:", isLoading);

  const [formState, inputHandler, setFormData] = useForm(
    {
      headline: {
        value: "",
        isValid: false,
      },
      journalText: {
        value: "",
        isValid: false,
      },
    },
    false
  );

  useEffect(() => {
    console.log("--- FETCHING ENTRY DATA ---");
    console.log("Fetching entry with ID:", entryId);
    
    const fetchEntry = async () => {
      try {
        const responseData = await sendRequest(
          `http://localhost:5005/api/journal/${entryId}`
        );
        
        console.log("Entry fetched successfully:", responseData.entry);
        
        setLoadedEntry(responseData.entry);
        setFormData(
          {
            headline: {
              value: responseData.entry.headline,
              isValid: true,
            },
            journalText: {
              value: responseData.entry.journalText,
              isValid: true,
            },
          },
          true
        );
        
        console.log("Form data initialized with entry values");
      } catch (err) {
        console.error("Failed to fetch entry:", err);
      }
    };
    fetchEntry();
  }, [sendRequest, entryId, setFormData]);

  const entryUpdateSubmitHandler = async (event) => {
    event.preventDefault();
    
    console.log("--- SUBMITTING UPDATE ---");
    console.log("Form is valid:", formState.isValid);
    console.log("Update request payload:", {
      headline: formState.inputs.headline.value,
      journalText: formState.inputs.journalText.value,
    });
    console.log("Sending to URL:", `http://localhost:5005/api/journal/${entryId}`);
    
    try {
      console.log("Sending update request...");
      
      const responseData = await sendRequest(
        `http://localhost:5005/api/journal/${entryId}`,
        "PATCH",
        JSON.stringify({
          headline: formState.inputs.headline.value,
          journalText: formState.inputs.journalText.value,
        }),
        {
          "Content-Type": "application/json",
        }
      );
      
      console.log("Response received:", responseData);
      console.log("Update successful!");
      console.log("setIsLoading should be triggered here");
      console.log("Navigating to:", "/" + auth.userId + "/journal");
      
      navigate("/" + auth.userId + "/journal");
      
      console.log("Navigation complete");
    } catch (err) {
      console.error("Update failed:", err);
      console.log("Error occurred, loading spinner should stop");
    }
  };

  console.log("Current render state - isLoading:", isLoading, "loadedEntry:", !!loadedEntry);

  if (isLoading) {
    console.log("Rendering loading spinner...");
    return (
      <div className="center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!loadedEntry && !error) {
    console.log("No entry loaded and no error - showing 'not found' message");
    return (
      <div className="center">
        <Card>
          <h2>Could not find entry!</h2>
        </Card>
      </div>
    );
  }

  console.log("Rendering update form");

  return (
    <React.Fragment>
      <ErrorModal error={error} onClear={clearError} />
      {!isLoading && loadedEntry && (
        <form className="place-form" onSubmit={entryUpdateSubmitHandler}>
          <Input
            id="headline"
            element="input"
            type="text"
            label="Headline"
            validators={[VALIDATOR_REQUIRE()]}
            errorText="Please enter a valid headline."
            onInput={inputHandler}
            initialValue={loadedEntry.headline}
            initialValid={true}
          />
          <Input
            id="journalText"
            element="textarea"
            label="Journal Text"
            validators={[VALIDATOR_MINLENGTH(5)]}
            errorText="Please enter valid text (min. 5 characters)."
            onInput={inputHandler}
            initialValue={loadedEntry.journalText}
            initialValid={true}
          />
          <Button type="submit" disabled={!formState.isValid}>
            UPDATE ENTRY
          </Button>
        </form>
      )}
    </React.Fragment>
  );
};

export default UpdateEntry;